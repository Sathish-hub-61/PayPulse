import os
import json
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import RidgeCV
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

def train_and_export():
    # Load dataset
    dataset_path = "ml/salary_dataset.csv"
    if not os.path.exists(dataset_path):
        raise FileNotFoundError(f"Dataset not found at {dataset_path}. Run generate_dataset.py first.")
        
    df = pd.read_csv(dataset_path)
    
    # Feature Engineering (Numerical and Decayed)
    df["YearsOfExperience_sqrt"] = np.sqrt(df["YearsOfExperience"])
    decay_factor = 1.0 / (1.0 + 0.22 * df["YearsOfExperience"])
    df["CollegeTier_Tier 1 (Elite)_decayed"] = (df["CollegeTier"] == "Tier 1 (Elite)").astype(float) * decay_factor
    df["CollegeTier_Tier 2 (High)_decayed"] = (df["CollegeTier"] == "Tier 2 (High)").astype(float) * decay_factor
    df["CollegeTier_Tier 3 (Standard)_decayed"] = (df["CollegeTier"] == "Tier 3 (Standard)").astype(float) * decay_factor
    df["Internships_decayed"] = df["Internships"].astype(float) * decay_factor
    
    target = "Salary"
    cat_cols = ["EducationLevel", "JobRole", "Industry", "Company", "LocationTier"]
    num_cols = ["YearsOfExperience", "YearsOfExperience_sqrt", "Certifications"]
    
    decayed_features = [
        "CollegeTier_Tier 1 (Elite)_decayed",
        "CollegeTier_Tier 2 (High)_decayed",
        "CollegeTier_Tier 3 (Standard)_decayed",
        "Internships_decayed"
    ]
    
    skills = [
        "Python", "React", "SQL", "Cloud (AWS/GCP)", "Machine Learning",
        "Project Management", "DevOps", "UI/UX Design", "Communication", "Product Strategy"
    ]
    
    # Split raw data first to prevent one-hot category level leakage
    df_train, df_test = train_test_split(df, test_size=0.2, random_state=42)
    
    # Perform One-Hot Encoding aligned to training set columns
    df_train_encoded = pd.get_dummies(df_train, columns=cat_cols, dtype=float)
    df_test_encoded = pd.get_dummies(df_test, columns=cat_cols, dtype=float)
    df_test_encoded = df_test_encoded.reindex(columns=df_train_encoded.columns, fill_value=0.0)
    
    encoded_cat_cols = []
    for col in df_train_encoded.columns:
        for cat in cat_cols:
            if col.startswith(cat + "_"):
                encoded_cat_cols.append(col)
                
    features = num_cols + skills + decayed_features + encoded_cat_cols
    
    X_train = df_train_encoded[features]
    y_train = df_train_encoded[target]
    X_test = df_test_encoded[features]
    y_test = df_test_encoded[target]
    
    # Model: Ridge Regression with 5-fold Cross-Validation hyperparameter tuning
    alphas = np.logspace(-3, 3, 100)
    model = RidgeCV(alphas=alphas, cv=5)
    model.fit(X_train, y_train)
    
    # Evaluation
    y_pred = model.predict(X_test)
    r2 = r2_score(y_test, y_pred)
    mae = mean_absolute_error(y_test, y_pred)
    rmse = np.sqrt(mean_squared_error(y_test, y_pred))
    
    # Create coefficients dictionary
    coef_dict = {}
    for feature, coef in zip(features, model.coef_):
        coef_dict[feature] = round(float(coef), 2)
        
    # Model data to export (including metadata to prevent frontend hardcoding)
    model_data = {
        "intercept": round(float(model.intercept_), 2),
        "coefficients": coef_dict,
        "metrics": {
            "r2": round(r2, 4),
            "mae": round(mae, 2),
            "rmse": round(rmse, 2),
            "num_samples": len(df),
            "best_alpha": round(float(model.alpha_), 4)
        },
        "categorical_mappings": {
            "EducationLevel": sorted(df["EducationLevel"].unique().tolist()),
            "JobRole": sorted(df["JobRole"].unique().tolist()),
            "Industry": sorted(df["Industry"].unique().tolist()),
            "Company": sorted(df["Company"].unique().tolist()),
            "LocationTier": sorted(df["LocationTier"].unique().tolist()),
            "CollegeTier": sorted(df["CollegeTier"].unique().tolist())
        },
        "skills": skills,
        "metadata": {
            "decay_factor": 0.22,
            "floor": 180000,
            "skill_alignments": {
                "Software Engineer": ["React", "Cloud (AWS/GCP)", "DevOps"],
                "Data Scientist": ["Python", "Machine Learning", "Cloud (AWS/GCP)"],
                "Product Manager": ["Product Strategy", "Project Management"],
                "UX Designer": ["UI/UX Design"]
            }
        }
    }
    
    # Ensure export directory exists
    os.makedirs("src", exist_ok=True)
    
    # Export model coefficients
    with open("src/model_data.json", "w") as f:
        json.dump(model_data, f, indent=2)
    print("Model coefficients V5 exported successfully.")
    print(f"Model Metrics: R2 Score = {r2:.4f}, MAE = {mae:.2f}, Selected Alpha = {model.alpha_:.4f}")

    # --- Compute & Export Market Statistics for Charts ---
    baseline_average = round(float(df["Salary"].mean()), 2)
    role_salaries = df.groupby("JobRole")["Salary"].mean().round(2).to_dict()
    edu_salaries = df.groupby("EducationLevel")["Salary"].mean().round(2).to_dict()
    ind_salaries = df.groupby("Industry")["Salary"].mean().round(2).to_dict()
    company_salaries = df.groupby("Company")["Salary"].mean().round(2).to_dict()
    
    # Experience Curve Trend per job role
    role_experience_curves = {}
    exp_bins = [0, 1, 2, 3, 5, 8, 10, 15, 20, 25]
    
    general_curve_salaries = []
    for y_val in exp_bins:
        if y_val == 0:
            subset = df[df["YearsOfExperience"] == 0]
        else:
            subset = df[(df["YearsOfExperience"] >= y_val - 1) & (df["YearsOfExperience"] <= y_val + 1)]
        if not subset.empty:
            general_curve_salaries.append(round(float(subset["Salary"].mean()), 2))
    role_experience_curves["General Market"] = general_curve_salaries
    
    for r in df["JobRole"].unique():
        role_subset = df[df["JobRole"] == r]
        role_curve_salaries = []
        for y_val in exp_bins:
            if y_val == 0:
                subset = role_subset[role_subset["YearsOfExperience"] == 0]
            else:
                subset = role_subset[(role_subset["YearsOfExperience"] >= y_val - 1) & (role_subset["YearsOfExperience"] <= y_val + 1)]
            if not subset.empty:
                role_curve_salaries.append(round(float(subset["Salary"].mean()), 2))
            else:
                role_curve_salaries.append(0.0)
        role_experience_curves[r] = role_curve_salaries
        
    # Skill premiums
    skill_coefs = []
    for s in skills:
        if s in coef_dict:
            skill_coefs.append({
                "name": s,
                "coefficient": coef_dict[s]
            })
    skill_coefs.sort(key=lambda x: x["coefficient"], reverse=True)
    
    market_stats = {
        "num_samples": len(df),
        "baseline_average": baseline_average,
        "average_salary_by_role": role_salaries,
        "average_salary_by_education": edu_salaries,
        "average_salary_by_industry": ind_salaries,
        "average_salary_by_company": company_salaries,
        "experience_vs_salary": {
            "years": exp_bins,
            "curves": role_experience_curves
        },
        "top_skills_by_coefficients": skill_coefs
    }
    
    # Export market statistics
    with open("src/market_stats.json", "w") as f:
        json.dump(market_stats, f, indent=2)
    print("Market statistics V5 exported successfully.")

if __name__ == "__main__":
    train_and_export()
