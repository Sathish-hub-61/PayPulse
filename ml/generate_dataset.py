import os
import numpy as np
import pandas as pd

def generate_salary_data(num_records=6000, seed=42):
    np.random.seed(seed)
    
    # Define categorical options
    roles = [
        "Software Engineer", "Data Scientist", "Product Manager", 
        "UX Designer", "Data Analyst", "Marketing Specialist", 
        "Sales Executive", "HR Manager", "QA Engineer"
    ]
    
    educations = ["High School", "Bachelors", "Masters", "PhD"]
    
    # 9 industry sectors
    industries = [
        "Tech", "Finance", "Healthcare", "Education", "Retail", 
        "Manufacturing", "Consulting", "Telecom", "FMCG"
    ]
    
    locations = ["Tier 1 (Metro)", "Tier 2 (City)", "Tier 3 (Town)"]
    
    college_tiers = ["Tier 1 (Elite)", "Tier 2 (High)", "Tier 3 (Standard)"]
    
    # 18 companies spanning tech, finance, consulting, FMCG, telecom, manufacturing, and generics
    companies = [
        "Google", "Microsoft", "McKinsey & Co.", "Goldman Sachs", 
        "Amazon", "Flipkart", "Hindustan Unilever", "Deloitte", 
        "Reliance Jio", "HDFC Bank", "TCS", "Infosys", "Wipro", 
        "Accenture", "Cognizant", "Other (Startup)", "Other (Mid-sized)", 
        "Other (Enterprise)"
    ]
    
    # 18 companies distribution matching job market shares
    company_probs = [
        0.015, 0.015, 0.015, 0.015,  # Top Tier Tech & Finance & Consulting
        0.015, 0.015, 0.015, 0.03,   # Unicorns, Consulting, FMCG
        0.03, 0.05,                  # Jio, HDFC
        0.10, 0.09, 0.08, 0.06, 0.05, # Service giants
        0.12, 0.185, 0.10             # Generic classifications
    ]
    
    skills_list = [
        "Python", "React", "SQL", "Cloud (AWS/GCP)", "Machine Learning",
        "Project Management", "DevOps", "UI/UX Design", "Communication", "Product Strategy"
    ]
    
    # Non-negative baseline salaries (representing entry-level baseline)
    base_salaries = {
        "Software Engineer": 250000,
        "Data Scientist": 300000,
        "Product Manager": 320000,
        "UX Designer": 220000,
        "Data Analyst": 200000,
        "Marketing Specialist": 180000,
        "Sales Executive": 160000,
        "HR Manager": 170000,
        "QA Engineer": 190000
    }
    
    # Calibrated non-negative company premiums based on real-world Indian benchmarks
    company_premiums = {
        "Google": 3800000,
        "Microsoft": 3400000,
        "McKinsey & Co.": 2400000,
        "Goldman Sachs": 2000000,
        "Amazon": 1500000,
        "Flipkart": 1800000,
        "Hindustan Unilever": 1800000,
        "Deloitte": 1200000,
        "Reliance Jio": 800000,
        "HDFC Bank": 400000,
        "TCS": 15000,
        "Infosys": 15000,
        "Wipro": 0,
        "Cognizant": 20000,
        "Accenture": 50000,
        "Other (Startup)": 30000,
        "Other (Mid-sized)": 70000,
        "Other (Enterprise)": 120000
    }
    
    # Non-negative education premiums
    education_premiums = {
        "High School": 0,
        "Bachelors": 40000,
        "Masters": 100000,
        "PhD": 220000
    }
    
    # Non-negative industry premiums
    industry_premiums = {
        "Education": 0,
        "Retail": 15000,
        "Manufacturing": 25000,
        "Healthcare": 50000,
        "Finance": 80000,
        "Tech": 120000,
        "Consulting": 120000,
        "Telecom": 60000,
        "FMCG": 100000
    }
    
    # Non-negative location premiums
    location_premiums = {
        "Tier 3 (Town)": 0,
        "Tier 2 (City)": 40000,
        "Tier 1 (Metro)": 120000
    }
    
    # Skill premiums
    skill_values = {
        "Python": 35000,
        "React": 25000,
        "SQL": 20000,
        "Cloud (AWS/GCP)": 45000,
        "Machine Learning": 70000,
        "Project Management": 35000,
        "DevOps": 45000,
        "UI/UX Design": 40000,
        "Communication": 15000,
        "Product Strategy": 50000
    }
    
    # College Tier premiums
    tier_premiums = {
        "Tier 1 (Elite)": 250000,
        "Tier 2 (High)": 120000,
        "Tier 3 (Standard)": 0
    }
    
    data = []
    
    for i in range(num_records):
        # Consume random numbers UNCONDITIONALLY to prevent random seed drift
        raw_exp = np.random.exponential(scale=6.0)
        is_fresher = np.random.choice([True, False], p=[0.20, 0.80])
        role = np.random.choice(roles)
        
        # Education conditional choice using uniform random draw (unconditional consumption)
        u_edu = np.random.rand()
        experience = 0.0 if is_fresher else min(25.0, round(raw_exp, 1))
        if 0.0 < experience < 0.5:
            experience = 0.5
            
        if role in ["Data Scientist", "Product Manager"] and experience > 2:
            if u_edu < 0.01: education = "High School"
            elif u_edu < 0.40: education = "Bachelors"
            elif u_edu < 0.88: education = "Masters"
            else: education = "PhD"
        else:
            if u_edu < 0.10: education = "High School"
            elif u_edu < 0.75: education = "Bachelors"
            elif u_edu < 0.95: education = "Masters"
            else: education = "PhD"
            
        industry = np.random.choice(industries, p=[0.25, 0.18, 0.12, 0.08, 0.10, 0.07, 0.10, 0.05, 0.05])
        company = np.random.choice(companies, p=company_probs)
        location = np.random.choice(locations, p=[0.50, 0.35, 0.15])
        
        college_tier = np.random.choice(college_tiers, p=[0.12, 0.33, 0.55])
        internship = np.random.choice([1, 0], p=[0.38, 0.62])
        
        # Skills choice consumes 10 uniform numbers unconditionally to prevent drift
        skills = {}
        for s in skills_list:
            prob = 0.10
            
            if role == "Software Engineer" and s in ["React", "Python", "Cloud (AWS/GCP)", "DevOps"]:
                prob = 0.65
            elif role == "Data Scientist" and s in ["Python", "Machine Learning", "SQL", "Cloud (AWS/GCP)"]:
                prob = 0.75
            elif role == "Data Analyst" and s in ["SQL", "Python", "Communication"]:
                prob = 0.70
            elif role == "Product Manager" and s in ["Product Strategy", "Project Management", "Communication"]:
                prob = 0.80
            elif role == "UX Designer" and s in ["UI/UX Design", "React", "Communication"]:
                prob = 0.75
            elif role == "Marketing Specialist" and s in ["Communication", "Project Management"]:
                prob = 0.50
            elif role == "Sales Executive" and s in ["Communication"]:
                prob = 0.70
                
            u_skill = np.random.rand()
            skills[s] = 1 if u_skill < prob else 0
            
        certifications = np.random.choice([0, 1, 2, 3, 4, 5], p=[0.40, 0.30, 0.18, 0.08, 0.03, 0.01])
        
        # Purely additive salary formulation
        salary = base_salaries[role]
        
        # Experience term (non-negative)
        if experience > 0:
            exp_term = 30000 * experience + 40000 * np.sqrt(experience)
        else:
            exp_term = 0
            
        salary += exp_term
        
        # College Tier & Internship premiums with experience decay
        decay_factor = 1.0 / (1.0 + 0.22 * experience)
        
        salary += tier_premiums[college_tier] * decay_factor
        
        if internship == 1:
            salary += 40000 * decay_factor
            
        # Company premium
        salary += company_premiums[company]
            
        # Education premium
        salary += education_premiums[education]
        
        # Industry premium
        salary += industry_premiums[industry]
        
        # Location premium
        salary += location_premiums[location]
        
        # Skills additions (optionally keeping role-specific boost for realistic checks)
        for s, active in skills.items():
            if active == 1:
                role_align = False
                if role == "Software Engineer" and s in ["React", "Cloud (AWS/GCP)", "DevOps"]: role_align = True
                elif role == "Data Scientist" and s in ["Python", "Machine Learning", "Cloud (AWS/GCP)"]: role_align = True
                elif role == "Product Manager" and s in ["Product Strategy", "Project Management"]: role_align = True
                elif role == "UX Designer" and s in ["UI/UX Design"]: role_align = True
                
                multiplier = 1.3 if role_align else 1.0
                salary += skill_values[s] * multiplier
                
        # Certifications
        salary += certifications * 10000
        
        # Additive normal noise (standard deviation is fixed at 15,000)
        noise = np.random.normal(0, 15000)
        salary += noise
        
        # Floor salary at 1.8 LPA, round to nearest 1000
        salary = max(180000, round(salary, -3))
        
        # Create record
        record = {
            "YearsOfExperience": experience,
            "EducationLevel": education,
            "JobRole": role,
            "Industry": industry,
            "Company": company,
            "LocationTier": location,
            "CollegeTier": college_tier,
            "Internships": internship,
            "Certifications": certifications,
            **skills,
            "Salary": salary
        }
        data.append(record)
        
    df = pd.DataFrame(data)
    return df

if __name__ == "__main__":
    os.makedirs("ml", exist_ok=True)
    df = generate_salary_data()
    df.to_csv("ml/salary_dataset.csv", index=False)
    print(f"Dataset generated successfully with {len(df)} records!")
    print(df.head())
