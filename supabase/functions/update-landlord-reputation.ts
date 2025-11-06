/**
 * SUPABASE EDGE FUNCTION: update-landlord-reputation
 * Real-time trigger that runs whenever a case outcome is created or updated
 * 
 * Deploy to Supabase:
 * supabase functions deploy update-landlord-reputation --no-verify
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { landlordName, caseOutcomeId } = await req.json()

    console.log(`[Trigger] Updating reputation for landlord: ${landlordName}`)

    // Fetch all cases for this landlord
    const { data: cases, error: casesError } = await supabaseClient
      .from('cases')
      .select('*')
      .eq('landlord_name', landlordName)

    if (casesError) throw casesError

    // Fetch all outcomes for this landlord
    const { data: outcomes, error: outcomesError } = await supabaseClient
      .from('case_outcomes')
      .select('*')
      .eq('landlord_name', landlordName)

    if (outcomesError) throw outcomesError

    // Calculate metrics
    const totalCases = cases?.length || 0
    
    const negligenceCases = cases?.filter(c => 
      c.issues && Array.isArray(c.issues) && c.issues.some((i: any) => 
        i.toLowerCase().includes('negligence') || 
        i.toLowerCase().includes('uninhabitable') ||
        i.toLowerCase().includes('health') ||
        i.toLowerCase().includes('safety')
      )
    ).length || 0

    const violationCases = cases?.filter(c => 
      c.issues && Array.isArray(c.issues) && c.issues.some((i: any) => 
        i.toLowerCase().includes('violation') || 
        i.toLowerCase().includes('illegal') ||
        i.toLowerCase().includes('fraud') ||
        i.toLowerCase().includes('retaliation')
      )
    ).length || 0

    const totalSettlement = outcomes?.reduce((sum, o) => sum + (Number(o.settlement_amount) || 0), 0) || 0

    // Calculate reputation score
    let score = 100

    // Penalties
    score -= negligenceCases * 15
    score -= violationCases * 25
    score -= Math.ceil(totalSettlement / 10000) * 10

    // Tenant wins
    const tenantWins = outcomes?.filter(o => o.won === true).length || 0
    score -= tenantWins * 10

    score = Math.max(0, Math.min(100, score))

    // Determine status
    let status = 'active'
    if (score < 40) status = 'crooked'
    else if (score < 60) status = 'negligent'
    else if (score < 80) status = 'flagged'

    // Determine risk level
    let riskLevel = 'LOW'
    if (score < 40) riskLevel = 'CRITICAL'
    else if (score < 60) riskLevel = 'HIGH'
    else if (score < 80) riskLevel = 'MEDIUM'

    console.log(`[Score] ${landlordName}: ${score} (${status})`)

    // Check if landlord record exists
    const { data: existingRecord } = await supabaseClient
      .from('landlord_reputation')
      .select('id, reputation_score')
      .eq('landlord_name', landlordName)
      .single()

    const landlordData = {
      landlord_name: landlordName,
      total_cases: totalCases,
      negligence_cases: negligenceCases,
      violation_cases: violationCases,
      settlement_total: totalSettlement,
      reputation_score: score,
      status: status,
      risk_level: riskLevel,
      violations: [], // Will be populated by AI analysis
      updated_at: new Date().toISOString()
    }

    let result
    if (existingRecord) {
      // Update existing record
      const { data, error } = await supabaseClient
        .from('landlord_reputation')
        .update(landlordData)
        .eq('landlord_name', landlordName)
        .select()
        .single()
      
      if (error) throw error
      result = data

      // Log score change
      const scoreChange = score - existingRecord.reputation_score
      if (scoreChange !== 0) {
        await supabaseClient
          .from('reputation_history')
          .insert({
            landlord_name: landlordName,
            old_score: existingRecord.reputation_score,
            new_score: score,
            change: scoreChange,
            reason: 'Case outcome updated',
            created_at: new Date().toISOString()
          })
      }
    } else {
      // Insert new record
      const { data, error } = await supabaseClient
        .from('landlord_reputation')
        .insert(landlordData)
        .select()
        .single()
      
      if (error) throw error
      result = data
    }

    // Trigger tenant alerts if score dropped significantly
    if (existingRecord && score < existingRecord.reputation_score - 15) {
      console.log(`[Alert] Significant score drop for ${landlordName}`)
      
      const { data: alerts } = await supabaseClient
        .from('tenant_alerts')
        .select('tenant_email')
        .eq('landlord_name', landlordName)
        .eq('active', true)

      if (alerts && alerts.length > 0) {
        // Send alerts (integrate with email service)
        console.log(`[Notify] Sending alerts to ${alerts.length} tenants`)
      }
    }

    // Call AI analysis (optional, async)
    try {
      const aiFunction = await fetch(
        `${Deno.env.get('SUPABASE_URL')}/functions/v1/analyze-landlord-patterns`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            landlordName,
            cases,
            outcomes,
            reputationScore: score
          })
        }
      )

      if (aiFunction.ok) {
        const aiResult = await aiFunction.json()
        console.log(`[AI Analysis] Completed for ${landlordName}`)
      }
    } catch (aiError) {
      console.error('AI analysis error (non-blocking):', aiError)
    }

    return new Response(
      JSON.stringify({
        success: true,
        landlord: result,
        metrics: {
          totalCases,
          negligenceCases,
          violationCases,
          totalSettlement,
          reputationScore: score,
          status,
          riskLevel
        }
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error: any) {
    console.error('Error updating reputation:', error)
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})
