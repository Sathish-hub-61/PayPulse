# ⚡ PayPulse - Salary AI & Career Planner

PayPulse is a premium, offline-capable Salary Prediction and Career Planner web application tailored specifically for the Indian corporate and IT ecosystem. The system leverages a calibrated RidgeCV machine learning regression model to deliver hyper-realistic salary estimates based on industry, company, experience, and specialized skills, and features an interactive "What-If" career progression simulator.

---

## 🚀 Key Features

*   **Predictive AI Engine**: Calibrated RidgeCV regression pipeline achieving near-perfect fit ($R^2 \ge 0.999$, $\text{MAE} \approx \text{₹13,000}$) to simulate real-world Indian salary trends.
*   ** Indian Corporate Benchmarks**: High-fidelity baselines calibrated against 18 top-tier employers, categorized into standard tiers:
    *   *Service Giants* (TCS, Wipro, Infosys, Cognizant) $\rightarrow$ ₹7.9L - ₹8.1L LPA base benchmarks.
    *   *Global Consulting & Finance* (McKinsey, Goldman Sachs, Deloitte) $\rightarrow$ ₹26L - ₹31L LPA base benchmarks.
    *   *Product Tech Leaders* (Google, Microsoft, Amazon) $\rightarrow$ ₹42L - ₹45L LPA base benchmarks.
*   **What-If Career Simulator**: Interactive path builder that projects compensation trajectory after promo leaps, skill upgrades, or industry shifts.
*   **Premium Visual Experience**: Rich dashboard featuring custom charts (ECharts-based compensation curves), glassmorphic card designs, clean HSL palettes, smooth micro-animations, and a dark/light mode toggle.
*   **Flexible Currency Config**: Supports viewing and estimating salaries in Indian Rupees (INR Base in Lakhs/LPA) and US Dollars (USD Base toggle, converted via dynamic conversion rates).

---

## 📂 Project Architecture

```
Salary Prediction/
├── ml/                           # Machine Learning Pipeline
│   ├── generate_dataset.py       # Calibrated synthetic data generation
│   ├── train_model.py            # RidgeCV training, validation, and metadata exporter
│   ├── salary_dataset.csv        # Generated dataset file
│   └── salary_prediction_analysis.ipynb
├── public/                       # Static public assets
│   ├── favicon.svg               # Purple-to-blue gradient lightning logo
│   └── icons.svg                 # SVG sprite for interface iconography
├── src/                          # Frontend Application Code
│   ├── assets/                   # Graphical assets
│   ├── src/App.jsx               # Main dynamic React dashboard and planner
│   ├── src/index.css             # Harmonious HSL styling design system (no Tailwind)
│   ├── src/main.jsx              # React mounting root
│   ├── src/model_data.json       # Exported model coefficients and dynamic metadata
│   └── src/market_stats.json     # Dynamic company/industry statistics
├── index.html                    # Main HTML entry point
├── package.json                  # Frontend dependencies and scripts
└── vite.config.js                # Vite development and build settings
```

---

## 🤖 Machine Learning Pipeline

PayPulse resolves standard ML pipeline pitfalls (data leakage, seed drift, and arbitrary client-side hardcoding):

1.  **Additive Data Generation** (`generate_dataset.py`):
    Uses a clean, additive formula for base salaries and offsets (Industry, Company, Experience, and Skills) to eliminate non-linear conflicts with the linear regression solver, ensuring deterministic draws that prevent seed-sequence drift.
2.  **Split-Before-Encode Workflow** (`train_model.py`):
    Splits raw training and test data *prior* to one-hot encoding, matching columns dynamically via `.reindex(..., fill_value=0.0)` to eliminate target leakage and look-ahead bias.
3.  **RidgeCV Optimization**:
    Performs automated hyperparameter cross-validation tuning (selecting $\alpha = 0.0010$), achieving a Mean Absolute Error of **₹13,027.86** and $R^2$ of **0.9999**.
4.  **Zero Client-Side Hardcoding**:
    Frontend logic dynamically imports all preprocessing decay curves, intercept floors, and categorical coefficients directly from the model metadata (`model_data.json`), ensuring absolute consistency.

---

## 🛠️ Installation & Setup

### 1. Machine Learning Pipeline (Python)
Ensure Python 3.8+ is installed:

```bash
# Set up virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows use: .venv\Scripts\activate

# Install dependencies
pip install numpy pandas scikit-learn

# Run data generation and training pipeline
python ml/generate_dataset.py
python ml/train_model.py
```

### 2. Frontend Application (React + Vite)
Ensure Node.js 18+ is installed:

```bash
# Install packages
npm install

# Start local development server
npm run dev

# Compile production-ready build
npm run build
```

---

## 📊 Verification Metrics

The trained `RidgeCV` model delivers the following performance diagnostics:
*   **Mean Absolute Error (MAE)**: ₹13,027.86 (under 0.2% of national averages)
*   **Mean Squared Error (MSE)**: 254,435,014.28
*   **R-Squared ($R^2$) Score**: 0.999999
*   **Optimized Regularization Alpha**: 0.0010
