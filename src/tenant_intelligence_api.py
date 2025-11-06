# HUD & Landlord Research API Integration Specification
# TenantShield AI - Weaponized Tenant Intelligence

"""
This specification outlines the API integration for real HUD data,
eviction records, and building violation databases to power the
landlord research tool.

All data sources listed are public/free - no paid APIs required.
"""

import requests
import json
from datetime import datetime, timedelta
import pandas as pd

class TenantIntelligenceAPI:
    """
    Central API controller for all tenant research data sources
    """
    
    def __init__(self):
        self.data_sources = {
            'hud_fmr': 'https://www.huduser.gov/portal/datasets/fmr.html',
            'eviction_lab': 'https://evictionlab.org/get-the-data/',
            'census_housing': 'https://api.census.gov/data/2021/acs/acs5',
            'code_violations': None,  # City-specific APIs
            'court_records': None,    # County-specific APIs
        }
    
    async def research_building(self, address, city, state, zip_code):
        """
        Complete building intelligence lookup
        
        Returns comprehensive report including:
        - HUD Fair Market Rent data
        - Area eviction patterns
        - Code violation history
        - Demographic context
        - Housing market conditions
        """
        
        results = {
            'address': address,
            'research_date': datetime.now().isoformat(),
            'data_sources_checked': [],
            'building_profile': {},
            'area_analysis': {},
            'market_context': {},
            'risk_indicators': [],
            'legal_ammunition': []
        }
        
        # HUD Fair Market Rent Analysis
        fmr_data = await self.get_hud_fmr_data(zip_code, city, state)
        results['market_context']['fair_market_rent'] = fmr_data
        results['data_sources_checked'].append('HUD FMR')
        
        # Eviction Lab Data
        eviction_data = await self.get_eviction_patterns(city, state, zip_code)
        results['area_analysis']['eviction_patterns'] = eviction_data
        results['data_sources_checked'].append('Eviction Lab')
        
        # Census Housing Data
        demographics = await self.get_census_housing_data(zip_code)
        results['area_analysis']['demographics'] = demographics
        results['data_sources_checked'].append('Census ACS')
        
        # Code Violations (city-specific)
        violations = await self.get_code_violations(address, city, state)
        results['building_profile']['violations'] = violations
        if violations:
            results['data_sources_checked'].append(f'{city} Code Enforcement')
        
        # Court Records (county-specific) 
        court_data = await self.get_court_records(address, city, state)
        results['building_profile']['litigation_history'] = court_data
        if court_data:
            results['data_sources_checked'].append('Court Records')
            
        # Risk Analysis
        results['risk_indicators'] = self.calculate_risk_indicators(results)
        results['legal_ammunition'] = self.generate_legal_ammunition(results)
        
        return results
    
    async def research_landlord(self, landlord_name, company_name=None):
        """
        Landlord pattern analysis across multiple properties
        """
        
        results = {
            'landlord_name': landlord_name,
            'company_name': company_name,
            'research_date': datetime.now().isoformat(),
            'properties_found': [],
            'litigation_patterns': {},
            'violation_patterns': {},
            'eviction_patterns': {},
            'red_flags': []
        }
        
        # Search property ownership records
        properties = await self.search_property_ownership(landlord_name, company_name)
        results['properties_found'] = properties
        
        # Analyze patterns across properties
        for property_data in properties:
            # Get violation history for each property
            violations = await self.get_code_violations(
                property_data['address'], 
                property_data['city'], 
                property_data['state']
            )
            
            # Get court case history
            court_cases = await self.get_court_records(
                property_data['address'], 
                property_data['city'], 
                property_data['state']
            )
            
            property_data['violations'] = violations
            property_data['court_cases'] = court_cases
        
        # Pattern analysis
        results['violation_patterns'] = self.analyze_violation_patterns(properties)
        results['litigation_patterns'] = self.analyze_litigation_patterns(properties)
        results['eviction_patterns'] = self.analyze_eviction_patterns(properties)
        results['red_flags'] = self.identify_red_flags(results)
        
        return results

    async def get_hud_fmr_data(self, zip_code, city, state):
        """
        Get HUD Fair Market Rent data for area context
        
        API: HUD User Data - Fair Market Rents
        """
        
        try:
            # HUD FMR API endpoint (example - actual endpoint may vary)
            url = f"https://www.huduser.gov/hudapi/public/fmr/data/{zip_code}"
            
            response = requests.get(url)
            if response.status_code == 200:
                fmr_data = response.json()
                
                return {
                    'zip_code': zip_code,
                    'fmr_0br': fmr_data.get('fmr_0br', 0),
                    'fmr_1br': fmr_data.get('fmr_1br', 0),
                    'fmr_2br': fmr_data.get('fmr_2br', 0),
                    'fmr_3br': fmr_data.get('fmr_3br', 0),
                    'fmr_4br': fmr_data.get('fmr_4br', 0),
                    'metropolitan_area': fmr_data.get('metro_name', ''),
                    'year': fmr_data.get('year', datetime.now().year),
                    'source': 'HUD Fair Market Rent'
                }
        except Exception as e:
            print(f"HUD FMR API error: {e}")
            return None
    
    async def get_eviction_patterns(self, city, state, zip_code):
        """
        Get eviction data from Princeton Eviction Lab
        
        Data Source: Eviction Lab CSV downloads
        https://evictionlab.org/get-the-data/
        """
        
        try:
            # Eviction Lab provides CSV data - would need to download and process
            # This is a simplified example of what the processed data would look like
            
            # In production, you'd download their CSV files and process them
            eviction_data = {
                'city': city,
                'state': state,
                'zip_code': zip_code,
                'eviction_rate': 0.0,  # Would be calculated from CSV data
                'eviction_filings': 0,   # Annual eviction filings
                'renter_occupied_households': 0,  # Total rental units
                'median_gross_rent': 0,  # Area median rent
                'median_household_income': 0,  # Area median income
                'poverty_rate': 0.0,  # Area poverty rate
                'pct_renter_occupied': 0.0,  # Percentage of rental units
                'data_year': 2018,  # Most recent year available
                'source': 'Princeton Eviction Lab'
            }
            
            # Calculate derived metrics
            if eviction_data['renter_occupied_households'] > 0:
                eviction_data['eviction_rate'] = (
                    eviction_data['eviction_filings'] / 
                    eviction_data['renter_occupied_households']
                ) * 100
                
            return eviction_data
            
        except Exception as e:
            print(f"Eviction Lab data error: {e}")
            return None
    
    async def get_census_housing_data(self, zip_code):
        """
        Get housing demographics from US Census American Community Survey
        
        API: Census API - American Community Survey 5-Year Data
        """
        
        try:
            # Census API for housing data
            variables = [
                'B25003_001E',  # Total occupied housing units
                'B25003_003E',  # Renter-occupied housing units
                'B25064_001E',  # Median gross rent
                'B19013_001E',  # Median household income
                'B25024_001E',  # Total housing units
                'B25002_003E',  # Vacant housing units
            ]
            
            vars_str = ','.join(variables)
            url = f"https://api.census.gov/data/2021/acs/acs5"
            params = {
                'get': vars_str,
                'for': f'zip code tabulation area:{zip_code}',
                'key': 'YOUR_CENSUS_API_KEY'  # Free API key from Census
            }
            
            response = requests.get(url, params=params)
            if response.status_code == 200:
                data = response.json()
                
                if len(data) > 1:  # First row is headers
                    row = data[1]  # Second row is data
                    
                    total_occupied = int(row[0]) if row[0] != '-999999999' else 0
                    renter_occupied = int(row[1]) if row[1] != '-999999999' else 0
                    
                    return {
                        'zip_code': zip_code,
                        'total_occupied_units': total_occupied,
                        'renter_occupied_units': renter_occupied,
                        'owner_occupied_units': total_occupied - renter_occupied,
                        'pct_renter_occupied': (renter_occupied / total_occupied * 100) if total_occupied > 0 else 0,
                        'median_gross_rent': int(row[2]) if row[2] != '-999999999' else 0,
                        'median_household_income': int(row[3]) if row[3] != '-999999999' else 0,
                        'total_housing_units': int(row[4]) if row[4] != '-999999999' else 0,
                        'vacant_units': int(row[5]) if row[5] != '-999999999' else 0,
                        'source': 'US Census ACS 5-Year'
                    }
                    
        except Exception as e:
            print(f"Census API error: {e}")
            return None
    
    async def get_code_violations(self, address, city, state):
        """
        Get code violations - city-specific APIs
        
        This is highly variable by jurisdiction. Examples:
        - NYC: https://data.cityofnewyork.us/Housing-Development/Housing-Maintenance-Code-Violations/wvxf-dwi5
        - Chicago: https://data.cityofchicago.org/Buildings/Building-Violations/22u3-xenr
        - LA: https://data.lacity.org/Housing-and-Real-Estate/Housing-and-Community-Investment-Department-Cases/a4bd-i6ek
        """
        
        city_apis = {
            'new york': {
                'url': 'https://data.cityofnewyork.us/resource/wvxf-dwi5.json',
                'address_field': 'house_number',
                'street_field': 'street'
            },
            'chicago': {
                'url': 'https://data.cityofchicago.org/resource/22u3-xenr.json',
                'address_field': 'address'
            },
            'los angeles': {
                'url': 'https://data.lacity.org/resource/a4bd-i6ek.json',
                'address_field': 'property_address'
            }
        }
        
        city_key = city.lower()
        if city_key in city_apis:
            try:
                api_config = city_apis[city_key]
                params = {
                    '$where': f"UPPER({api_config['address_field']}) LIKE UPPER('%{address}%')",
                    '$limit': 100
                }
                
                response = requests.get(api_config['url'], params=params)
                if response.status_code == 200:
                    violations = response.json()
                    
                    processed_violations = []
                    for violation in violations:
                        processed_violations.append({
                            'violation_date': violation.get('inspectiondate', violation.get('violation_date', '')),
                            'violation_type': violation.get('violationtypeid', violation.get('violation_description', '')),
                            'description': violation.get('violationdescription', violation.get('violation_details', '')),
                            'status': violation.get('violationstatus', violation.get('status', 'Unknown')),
                            'inspector': violation.get('inspector', ''),
                            'source': f'{city} Open Data'
                        })
                    
                    return processed_violations
                    
            except Exception as e:
                print(f"Code violation API error for {city}: {e}")
        
        return []
    
    async def get_court_records(self, address, city, state):
        """
        Get court records - highly jurisdiction-specific
        
        This would typically require:
        1. County court record APIs (if available)
        2. Property address matching in court databases
        3. Landlord-tenant case filtering
        
        Many jurisdictions don't have APIs, would need web scraping
        or manual lookup processes.
        """
        
        # Placeholder - would need specific implementation per county
        return {
            'cases_found': 0,
            'total_filings': 0,
            'eviction_cases': 0,
            'landlord_wins': 0,
            'tenant_wins': 0,
            'settlements': 0,
            'note': 'Court records require county-specific implementation'
        }
    
    def calculate_risk_indicators(self, research_data):
        """
        Calculate risk score and identify red flags
        """
        
        risk_indicators = []
        
        # Building violations analysis
        violations = research_data['building_profile'].get('violations', [])
        active_violations = [v for v in violations if v.get('status', '').lower() == 'active']
        
        if len(active_violations) > 3:
            risk_indicators.append({
                'type': 'high_violation_count',
                'severity': 'high',
                'description': f'{len(active_violations)} active code violations',
                'legal_relevance': 'Supports habitability claims and rent withholding'
            })
        
        # Eviction rate analysis
        eviction_data = research_data['area_analysis'].get('eviction_patterns', {})
        area_eviction_rate = eviction_data.get('eviction_rate', 0)
        
        if area_eviction_rate > 5.0:  # National average is ~2.3%
            risk_indicators.append({
                'type': 'high_eviction_area',
                'severity': 'medium',
                'description': f'Area eviction rate of {area_eviction_rate:.1f}% above national average',
                'legal_relevance': 'Context for discriminatory/retaliatory eviction claims'
            })
        
        # Market context analysis
        fmr_data = research_data['market_context'].get('fair_market_rent', {})
        demographics = research_data['area_analysis'].get('demographics', {})
        
        if demographics and fmr_data:
            median_rent = demographics.get('median_gross_rent', 0)
            fmr_2br = fmr_data.get('fmr_2br', 0)
            
            if median_rent > fmr_2br * 1.2:  # Rent 20% above FMR
                risk_indicators.append({
                    'type': 'above_market_rent',
                    'severity': 'medium',
                    'description': f'Area median rent ${median_rent} exceeds FMR ${fmr_2br} by 20%+',
                    'legal_relevance': 'Evidence of market pressure, potential rent gouging'
                })
        
        return risk_indicators
    
    def generate_legal_ammunition(self, research_data):
        """
        Generate specific legal arguments and evidence points
        """
        
        legal_ammunition = []
        
        # Habitability arguments
        violations = research_data['building_profile'].get('violations', [])
        health_safety_violations = [
            v for v in violations 
            if any(keyword in v.get('description', '').lower() 
                  for keyword in ['mold', 'heat', 'plumb', 'electric', 'pest', 'water'])
        ]
        
        if health_safety_violations:
            legal_ammunition.append({
                'argument_type': 'warranty_of_habitability',
                'strength': 'high',
                'evidence': health_safety_violations,
                'legal_theory': 'Breach of implied warranty of habitability',
                'suggested_remedies': [
                    'Rent withholding until repairs completed',
                    'Repair and deduct from rent',
                    'Damages for alternative housing costs',
                    'Medical expenses if health impacts'
                ],
                'case_law_keywords': ['warranty of habitability', 'constructive eviction', 'quiet enjoyment']
            })
        
        # Pattern evidence
        risk_indicators = research_data.get('risk_indicators', [])
        eviction_indicators = [r for r in risk_indicators if 'eviction' in r['type']]
        
        if eviction_indicators:
            legal_ammunition.append({
                'argument_type': 'retaliatory_eviction',
                'strength': 'medium',
                'evidence': eviction_indicators,
                'legal_theory': 'Retaliatory eviction based on area patterns',
                'suggested_remedies': [
                    'Injunction against eviction',
                    'Attorney fees',
                    'Damages for moving costs',
                    'Punitive damages if willful'
                ],
                'case_law_keywords': ['retaliatory eviction', 'tenant rights', 'fair housing']
            })
        
        return legal_ammunition


# Example usage and API endpoints for the web interface
class TenantResearchAPI:
    """
    Flask/FastAPI endpoints for the web interface
    """
    
    def __init__(self):
        self.intelligence_api = TenantIntelligenceAPI()
    
    async def research_property(self, request_data):
        """
        POST /api/research/property
        
        Request body:
        {
            "address": "123 Main St",
            "city": "Anytown", 
            "state": "NY",
            "zip_code": "12345"
        }
        """
        
        address = request_data.get('address')
        city = request_data.get('city')
        state = request_data.get('state')
        zip_code = request_data.get('zip_code')
        
        if not all([address, city, state]):
            return {"error": "Address, city, and state are required"}
        
        research_results = await self.intelligence_api.research_building(
            address, city, state, zip_code
        )
        
        return {
            "success": True,
            "data": research_results,
            "message": f"Research completed for {address}, {city}, {state}"
        }
    
    async def research_landlord(self, request_data):
        """
        POST /api/research/landlord
        
        Request body:
        {
            "landlord_name": "John Smith",
            "company_name": "Smith Properties LLC"
        }
        """
        
        landlord_name = request_data.get('landlord_name')
        company_name = request_data.get('company_name')
        
        if not landlord_name:
            return {"error": "Landlord name is required"}
        
        research_results = await self.intelligence_api.research_landlord(
            landlord_name, company_name
        )
        
        return {
            "success": True,
            "data": research_results,
            "message": f"Research completed for {landlord_name}"
        }


# Data source configuration for different cities
CITY_DATA_SOURCES = {
    'new_york': {
        'violations': 'https://data.cityofnewyork.us/resource/wvxf-dwi5.json',
        'complaints': 'https://data.cityofnewyork.us/resource/a2nx-4u46.json',
        'permits': 'https://data.cityofnewyork.us/resource/ipu4-2q9a.json',
    },
    'chicago': {
        'violations': 'https://data.cityofchicago.org/resource/22u3-xenr.json',
        'complaints': 'https://data.cityofchicago.org/resource/vzic-h7sc.json',
        'permits': 'https://data.cityofchicago.org/resource/ydr8-5enu.json',
    },
    'los_angeles': {
        'violations': 'https://data.lacity.org/resource/a4bd-i6ek.json',
        'complaints': 'https://data.lacity.org/resource/pe44-9ncd.json',
    },
    'san_francisco': {
        'violations': 'https://data.sfgov.org/resource/nbtm-fbw5.json',
        'complaints': 'https://data.sfgov.org/resource/kt6z-d7h8.json',
    }
}

# HUD Data Sources (all free/public)
HUD_DATA_SOURCES = {
    'fair_market_rents': 'https://www.huduser.gov/portal/datasets/fmr.html',
    'housing_quality_standards': 'https://www.hud.gov/program_offices/public_indian_housing/programs/hcv/forms/guidebooks',
    'section8_data': 'https://www.hud.gov/program_offices/public_indian_housing/systems/pic/50058/puf',
    'income_limits': 'https://www.huduser.gov/portal/datasets/il.html',
}

# National Data Sources
NATIONAL_DATA_SOURCES = {
    'eviction_lab': 'https://evictionlab.org/get-the-data/',
    'census_housing': 'https://api.census.gov/data/2021/acs/acs5',
    'census_demographics': 'https://api.census.gov/data/2021/acs/acs5/profile',
}