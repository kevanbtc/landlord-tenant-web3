# 🚀 TenantShield AI - Production Deployment Guide

## Netlify Deployment Checklist

### ✅ Pre-Deployment Requirements Completed
- [x] **Legal Compliance Framework** - LEGAL_COMPLIANCE_AUDIT.md created
- [x] **Legal Pages** - Privacy Policy, Terms of Service, Cookie Policy with proper styling
- [x] **Netlify Configuration** - netlify.toml with security headers and build settings
- [x] **Environment Variables Documentation** - .env.production.example with 100+ variables

### 🔧 Netlify Dashboard Configuration (Required Actions)

#### 1. Site Setup
```bash
# Connect your GitHub repository to Netlify
Site settings → Build & deploy → Repository
- Repository: github.com/your-username/legal-ai-swarm
- Branch: main
- Build command: npm run build
- Publish directory: web-interface/dist/
```

#### 2. Environment Variables (Critical - Set These First)

Navigate to: **Site settings → Environment variables**

**Essential API Keys:**
```bash
# Legal Compliance
REACT_APP_ENVIRONMENT=production
REACT_APP_UPL_DISCLAIMER_ENABLED=true
REACT_APP_PRIVACY_POLICY_VERSION=1.0

# Core APIs (Get from respective providers)
REACT_APP_HUD_API_KEY=your_hud_api_key_here
REACT_APP_CENSUS_API_KEY=your_census_api_key_here  
REACT_APP_EVICTION_LAB_API=your_eviction_lab_key_here

# AI Services
REACT_APP_OPENAI_API_KEY=your_openai_api_key_here
REACT_APP_OPENAI_MODEL=gpt-4-turbo

# Analytics & Support
REACT_APP_GOOGLE_ANALYTICS_ID=G-YOUR_GA4_ID
REACT_APP_INTERCOM_APP_ID=your_intercom_app_id

# Payment Processing
REACT_APP_STRIPE_PUBLISHABLE_KEY=pk_live_your_stripe_key

# Security
REACT_APP_SENTRY_DSN=https://your_sentry_dsn@sentry.io/project
```

#### 3. Build Settings
```toml
# Already configured in netlify.toml
Base directory: web-interface/
Build command: npm run build
Publish directory: web-interface/dist/
```

#### 4. Domain Configuration
```bash
# Set up custom domain
Domain settings → Add custom domain
- Primary domain: tenantshield.ai
- Redirect www to apex domain
- Enable HTTPS (automatic with Let's Encrypt)
```

### 🔐 API Keys & Services Setup

#### Required External Services:

1. **HUD User APIs**
   - Register at: https://www.huduser.gov/hudapi/
   - Required for: Fair Market Rent data, housing assistance info
   - Rate limits: 1,000 requests/hour

2. **US Census Bureau**
   - Register at: https://api.census.gov/data/key_signup.html
   - Required for: Demographics, housing statistics
   - Rate limits: 500 requests/day (free tier)

3. **OpenAI API**
   - Register at: https://platform.openai.com/
   - Required for: AI document generation, legal analysis
   - Cost: Pay-per-use (monitor usage)

4. **Stripe Payment Processing**
   - Register at: https://dashboard.stripe.com/
   - Required for: Subscription billing, case payments
   - Setup: Products for $9.99/month and $49/case

5. **Google Analytics 4**
   - Setup at: https://analytics.google.com/
   - Required for: Usage analytics (GDPR compliant)
   - Configure: Enhanced ecommerce tracking

6. **Intercom Customer Support**
   - Register at: https://www.intercom.com/
   - Required for: Live chat support
   - Features needed: Help desk, knowledge base

#### Optional but Recommended:

7. **Sentry Error Tracking**
   - Register at: https://sentry.io/
   - Benefits: Real-time error monitoring
   - Setup: React integration

8. **Eviction Lab Data**
   - Contact: https://evictionlab.org/
   - Benefits: Enhanced eviction data
   - Academic/nonprofit discounts available

### 🏗️ Backend Infrastructure (Docker Container)

The frontend connects to a dockerized backend. You'll need:

#### Database Services:
```yaml
# docker-compose.prod.yml (for backend deployment)
services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: tenantshield_prod
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    
  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.9.0
    environment:
      - discovery.type=single-node
      - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
```

#### Backend API Deployment Options:

**Option 1: Railway (Recommended for MVP)**
```bash
# Deploy backend container to Railway
railway login
railway new tenantshield-api
railway add postgresql redis
railway deploy
```

**Option 2: DigitalOcean App Platform**
```bash
# Create app from Docker image
doctl apps create --spec app-spec.yml
```

**Option 3: AWS ECS/Fargate**
```bash
# More complex but scalable
aws ecs create-cluster --cluster-name tenantshield-prod
```

### 📋 Deployment Steps

#### Step 1: Repository Preparation
```bash
# Ensure your repo structure matches:
legal-ai-swarm/
├── netlify.toml
├── .env.production.example
├── web-interface/
│   ├── package.json
│   ├── src/
│   ├── public/
│   ├── index.html
│   ├── privacy-policy.html
│   ├── terms-of-service.html
│   ├── cookie-policy.html
│   └── legal-pages.css
└── api/ (Docker backend)
```

#### Step 2: Netlify Site Creation
1. **Connect Repository**: Link your GitHub repo to Netlify
2. **Configure Build**: Settings auto-loaded from netlify.toml
3. **Set Environment Variables**: Add all required API keys
4. **Deploy**: Trigger first deployment

#### Step 3: Domain & SSL Setup
```bash
# After successful deployment:
1. Add custom domain: tenantshield.ai
2. Configure DNS records (provided by Netlify)
3. Enable HTTPS (automatic)
4. Test all legal pages and redirects
```

#### Step 4: Backend Integration
```bash
# Update API URLs in environment variables:
REACT_APP_API_BASE_URL=https://your-backend-url.com
REACT_APP_BLOCKCHAIN_ENDPOINT=https://your-blockchain-service.com

# Test API connectivity from frontend
```

### 🧪 Testing & Validation

#### Legal Compliance Testing:
```bash
# Test all legal pages load properly:
curl -I https://tenantshield.ai/privacy-policy.html
curl -I https://tenantshield.ai/terms-of-service.html  
curl -I https://tenantshield.ai/cookie-policy.html

# Verify security headers:
curl -I https://tenantshield.ai/ | grep -E "(Strict-Transport|Content-Security|X-Frame)"
```

#### Functionality Testing:
- [ ] Landing page loads with tenant-focused content
- [ ] Legal disclaimers visible and prominent
- [ ] Emergency resources section accessible
- [ ] Landlord research tool functional (with test data)
- [ ] Cookie consent banner appears for EU visitors
- [ ] Payment integration works (test mode first)
- [ ] AI agents respond appropriately
- [ ] Evidence upload and blockchain timestamping

#### Performance Testing:
- [ ] Lighthouse score >90 (performance, accessibility, SEO)
- [ ] Page load times <3 seconds
- [ ] Mobile responsiveness
- [ ] Cross-browser compatibility

### 🚨 Security & Compliance Verification

#### GDPR Compliance Checklist:
- [ ] Cookie consent banner implemented
- [ ] Privacy policy covers all data collection
- [ ] User data export functionality
- [ ] Right to be forgotten (data deletion)
- [ ] Data processing lawful basis documented

#### UPL (Unauthorized Practice of Law) Compliance:
- [ ] Clear disclaimers on every page
- [ ] "NOT a law firm" prominently displayed
- [ ] Attorney consultation recommendations
- [ ] Emergency resources for urgent situations
- [ ] Limitation of liability clearly stated

#### Security Headers Verification:
```bash
# Check security headers are properly set:
curl -I https://tenantshield.ai/
# Should include:
# - Strict-Transport-Security
# - Content-Security-Policy
# - X-Frame-Options: DENY
# - X-Content-Type-Options: nosniff
```

### 📊 Post-Deployment Monitoring

#### Set Up Monitoring:
1. **Google Analytics**: Track usage patterns
2. **Sentry**: Monitor errors and performance
3. **Uptime Robot**: Monitor site availability
4. **Security scanners**: Regular vulnerability scans

#### Legal Compliance Monitoring:
- Monthly review of legal disclaimers
- Quarterly privacy policy updates
- Annual security audit
- GDPR compliance reporting (if EU users)

### 🆘 Emergency Procedures

#### If Site Goes Down:
1. Check Netlify deployment status
2. Verify DNS configuration
3. Check backend API health
4. Review recent changes in Git

#### Legal Issues:
1. Contact legal@tenantshield.ai immediately
2. Document the issue and response
3. Update disclaimers if needed
4. Notify users of any changes

#### Security Incident Response:
1. Identify and contain the issue
2. Assess data exposure risk
3. Notify affected users (GDPR requirement)
4. Document incident for compliance

### 📞 Support Contacts

- **Netlify Support**: https://www.netlify.com/support/
- **Domain Issues**: Your domain registrar
- **Legal Questions**: Consult with qualified attorney
- **GDPR Compliance**: Data protection officer
- **Payment Issues**: Stripe support dashboard

---

## 🎯 Success Metrics

After deployment, monitor these KPIs:
- **User Engagement**: Time on site, pages per session
- **Conversion Rates**: Free to paid subscriptions
- **Legal Compliance**: Zero UPL complaints, GDPR compliance
- **Performance**: <3s load times, >95% uptime
- **User Satisfaction**: Support ticket volume, ratings

**Deployment Target Date**: November 6, 2025  
**Go-Live Status**: Ready for production with legal compliance ✅