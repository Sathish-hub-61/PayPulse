import React, { useState, useEffect, useRef } from 'react';
import ReactECharts from 'echarts-for-react';
import { 
  Calculator, 
  TrendingUp, 
  LineChart as ChartIcon, 
  MessageSquare, 
  Sun, 
  Moon, 
  User, 
  Award, 
  Briefcase, 
  MapPin, 
  Sparkles, 
  ArrowRight, 
  GraduationCap,
  Copy,
  Info
} from 'lucide-react';
import modelData from './model_data.json';
import marketStats from './market_stats.json';

// Utility to format currency
const formatVal = (val, currency) => {
  if (currency === 'INR') {
    const lpa = (val / 100000).toFixed(1);
    return '₹' + Math.round(val).toLocaleString('en-IN') + ` (${lpa} LPA)`;
  }
  const usd = val / 83;
  return '$' + Math.round(usd).toLocaleString('en-US');
};

export default function App() {
  const [theme, setTheme] = useState('dark');
  const [currency, setCurrency] = useState('INR'); 
  const [activeTab, setActiveTab] = useState('predictor');
  
  // Predictor state (V4 company-specific)
  const [inputs, setInputs] = useState({
    careerStage: 'experienced',
    YearsOfExperience: 3.0,
    CollegeTier: 'Tier 3 (Standard)',
    Internships: false,
    Certifications: 1,
    JobRole: 'Software Engineer',
    EducationLevel: 'Bachelors',
    Industry: 'Tech',
    Company: 'Other (Mid-sized)', // Default brand
    LocationTier: 'Tier 1 (Metro)',
    skills: {
      Python: true,
      React: true,
      SQL: true,
      'Cloud (AWS/GCP)': false,
      'Machine Learning': false,
      'Project Management': false,
      DevOps: false,
      'UI/UX Design': false,
      Communication: true,
      'Product Strategy': false
    }
  });

  // What-If planner state
  const [targetInputs, setTargetInputs] = useState({
    careerStage: 'experienced',
    YearsOfExperience: 5.0,
    CollegeTier: 'Tier 3 (Standard)',
    Internships: false,
    Certifications: 2,
    JobRole: 'Software Engineer',
    EducationLevel: 'Masters',
    Industry: 'Tech',
    Company: 'Google', // Default target upgrade
    LocationTier: 'Tier 1 (Metro)',
    skills: {
      Python: true,
      React: true,
      SQL: true,
      'Cloud (AWS/GCP)': true,
      'Machine Learning': false,
      'Project Management': false,
      DevOps: true,
      'UI/UX Design': false,
      Communication: true,
      'Product Strategy': false
    }
  });

  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'assistant',
      text: 'Hello! I am your interactive Salary AI Assistant. Since I have access to specific company coefficients (like Google, Amazon, TCS, Infosys), you can ask me to run employer comparisons!\n\nTry asking me: "Compare Google vs TCS" or "Amazon vs Razorpay" and I will compute the exact salary gap for your current profile!'
    }
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const copyCurrentToTarget = () => {
    setTargetInputs(JSON.parse(JSON.stringify(inputs)));
  };

  const calculateSalary = (profile) => {
    if (!modelData || !modelData.coefficients) return 0;
    
    let salary = modelData.intercept;
    
    const exp = profile.careerStage === 'fresher' ? 0.0 : (parseFloat(profile.YearsOfExperience) || 0);
    if (modelData.coefficients["YearsOfExperience"]) {
      salary += exp * modelData.coefficients["YearsOfExperience"];
    }
    if (modelData.coefficients["YearsOfExperience_sqrt"]) {
      salary += Math.sqrt(exp) * modelData.coefficients["YearsOfExperience_sqrt"];
    }
    
    const decayFactor = modelData.metadata?.decay_factor ?? 0.22;
    const decay = 1.0 / (1.0 + decayFactor * exp);
    
    const tier = profile.CollegeTier;
    const tierFeat = `CollegeTier_${tier}_decayed`;
    if (modelData.coefficients[tierFeat]) {
      salary += modelData.coefficients[tierFeat] * decay;
    }
    
    const internshipVal = profile.Internships ? 1 : 0;
    if (modelData.coefficients["Internships_decayed"]) {
      salary += internshipVal * modelData.coefficients["Internships_decayed"] * decay;
    }
    
    const certs = parseInt(profile.Certifications) || 0;
    if (modelData.coefficients["Certifications"]) {
      salary += certs * modelData.coefficients["Certifications"];
    }
    
    modelData.skills.forEach(s => {
      if (profile.skills[s] && modelData.coefficients[s]) {
        let bonus = modelData.coefficients[s];
        
        const role = profile.JobRole;
        const alignments = modelData.metadata?.skill_alignments?.[role] || [];
        const roleAlign = alignments.includes(s);
        
        if (roleAlign) {
          bonus *= 1.30;
        }
        
        salary += bonus;
      }
    });
    
    const categories = {
      EducationLevel: profile.EducationLevel,
      JobRole: profile.JobRole,
      Industry: profile.Industry,
      Company: profile.Company,
      LocationTier: profile.LocationTier
    };
    
    Object.entries(categories).forEach(([cat, val]) => {
      const featName = `${cat}_${val}`;
      if (modelData.coefficients[featName]) {
        salary += modelData.coefficients[featName];
      }
    });
    
    const floor = modelData.metadata?.floor ?? 180000;
    return Math.max(floor, Math.round(salary / 1000) * 1000); 
  };

  const currentPredictedSalary = calculateSalary(inputs);
  const targetPredictedSalary = calculateSalary(targetInputs);

  const getBreakdown = (profile) => {
    if (!modelData) return [];
    
    const exp = profile.careerStage === 'fresher' ? 0.0 : (parseFloat(profile.YearsOfExperience) || 0);
    const certs = parseInt(profile.Certifications) || 0;
    const decayFactor = modelData.metadata?.decay_factor ?? 0.22;
    const decay = 1.0 / (1.0 + decayFactor * exp);
    
    const expVal = (exp * (modelData.coefficients["YearsOfExperience"] || 0)) + 
                   (Math.sqrt(exp) * (modelData.coefficients["YearsOfExperience_sqrt"] || 0));
                   
    const items = [
      { name: 'Market Starting Base (Intercept)', value: modelData.intercept },
    ];
    
    if (profile.careerStage !== 'fresher') {
      items.push({ name: `Years of Experience (${exp} yrs)`, value: expVal });
    }
    
    const tierVal = (modelData.coefficients[`CollegeTier_${profile.CollegeTier}_decayed`] || 0) * decay;
    if (tierVal !== 0) {
      items.push({ name: `College Reputation (${profile.CollegeTier})`, value: tierVal, note: profile.careerStage !== 'fresher' ? 'Decayed with Experience' : '' });
    }
    
    const internshipVal = profile.Internships ? 1 : 0;
    const internVal = (modelData.coefficients["Internships_decayed"] || 0) * internshipVal * decay;
    if (internVal > 0) {
      items.push({ name: 'Prior Internship Completed', value: internVal, note: profile.careerStage !== 'fresher' ? 'Decayed with Experience' : '' });
    }
    
    items.push(
      { name: `Job Role Designation (${profile.JobRole})`, value: modelData.coefficients[`JobRole_${profile.JobRole}`] || 0 },
      { name: `Education Level (${profile.EducationLevel})`, value: modelData.coefficients[`EducationLevel_${profile.EducationLevel}`] || 0 },
      { name: `Industry Sector (${profile.Industry})`, value: modelData.coefficients[`Industry_${profile.Industry}`] || 0 },
      { name: `Employer Brand (${profile.Company})`, value: modelData.coefficients[`Company_${profile.Company}`] || 0 },
      { name: `Location Tier (${profile.LocationTier})`, value: modelData.coefficients[`LocationTier_${profile.LocationTier}`] || 0 }
    );
    
    let skillsTotal = 0;
    modelData.skills.forEach(s => {
      if (profile.skills[s] && modelData.coefficients[s]) {
        let val = modelData.coefficients[s];
        const role = profile.JobRole;
        const alignments = modelData.metadata?.skill_alignments?.[role] || [];
        const roleAlign = alignments.includes(s);
        if (roleAlign) val *= 1.30;
        
        skillsTotal += val;
      }
    });
    if (skillsTotal > 0) {
      items.push({ name: 'Acquired Technical Skills', value: skillsTotal });
    }
    
    const certsVal = certs * (modelData.coefficients["Certifications"] || 0);
    if (certsVal > 0) {
      items.push({ name: `Professional Certifications (${certs})`, value: certsVal });
    }
    
    return items.sort((a, b) => b.value - a.value);
  };

  const currentBreakdown = getBreakdown(inputs);

  const getSkillRecommendations = () => {
    if (!modelData) return [];
    const inactiveSkills = modelData.skills.filter(s => !inputs.skills[s]);
    
    return inactiveSkills.map(s => {
      let value = modelData.coefficients[s] || 0;
      const role = inputs.JobRole;
      const alignments = modelData.metadata?.skill_alignments?.[role] || [];
      const roleAlign = alignments.includes(s);
      if (roleAlign) value *= 1.30;
      
      return { skill: s, value };
    }).sort((a, b) => b.value - a.value).slice(0, 3);
  };

  const skillRecommendations = getSkillRecommendations();

  // Dynamic chatbot parser to identify and compare specific company brands
  const handleSendMessage = (textToSend) => {
    const text = textToSend || chatInput;
    if (!text.trim()) return;
    
    const userMessage = { sender: 'user', text };
    setChatMessages(prev => [...prev, userMessage]);
    if (!textToSend) setChatInput('');
    
    setTimeout(() => {
      let reply = "";
      const query = text.toLowerCase();
      
      // Detect specific companies in the query
      const matchedCompanies = [];
      modelData.categorical_mappings.Company.forEach(c => {
        if (query.includes(c.toLowerCase())) {
          matchedCompanies.push(c);
        }
      });

      if (matchedCompanies.length >= 2) {
        const compA = matchedCompanies[0];
        const compB = matchedCompanies[1];
        const sA = calculateSalary({ ...inputs, Company: compA });
        const sB = calculateSalary({ ...inputs, Company: compB });
        const diff = Math.abs(sA - sB);
        const higher = sA > sB ? compA : compB;
        
        reply = `Performing dynamic brand comparison for your current profile (*${inputs.JobRole}* with *${inputs.careerStage === 'fresher' ? '0' : inputs.YearsOfExperience}* yrs exp):\n\n` +
                `* Projected salary at **${compA}**: **${formatVal(sA, currency)}**\n` +
                `* Projected salary at **${compB}**: **${formatVal(sB, currency)}**\n\n` +
                `**Insight**: Transitioning to **${higher}** provides a predicted premium of **${formatVal(diff, currency)}** (+${Math.round(diff / Math.min(sA, sB) * 100)}%)!`;
      }
      else if (query.includes('tech vs finance') || query.includes('finance vs tech') || (query.includes('industry') && query.includes('compare'))) {
        const sTech = calculateSalary({ ...inputs, Industry: 'Tech' });
        const sFinance = calculateSalary({ ...inputs, Industry: 'Finance' });
        const diff = Math.abs(sTech - sFinance);
        const higher = sTech > sFinance ? 'Tech' : 'Finance';
        
        reply = `Performing dynamic calculation for your current profile:\n\n` +
                `* Projected salary in **Tech**: **${formatVal(sTech, currency)}**\n` +
                `* Projected salary in **Finance**: **${formatVal(sFinance, currency)}**\n\n` +
                `**Insight**: Shifting to the **${higher}** sector yields an estimated increase of **${formatVal(diff, currency)}**!`;
      } 
      else if (query.includes('masters vs bachelors') || query.includes('master vs bachelor') || query.includes('masters degree') || query.includes('worth it')) {
        const sBach = calculateSalary({ ...inputs, EducationLevel: 'Bachelors' });
        const sMast = calculateSalary({ ...inputs, EducationLevel: 'Masters' });
        const diff = sMast - sBach;
        
        reply = `Running a degree-premium regression check for your profile:\n\n` +
                `* With a **Bachelors Degree**: **${formatVal(sBach, currency)}**\n` +
                `* With a **Masters Degree**: **${formatVal(sMast, currency)}**\n\n` +
                `**Insight**: Upgrading to a Master's degree results in a projected premium of **+${formatVal(diff, currency)}**!`;
      }
      else if (query.includes('fresher') || query.includes('starting') || query.includes('college') || query.includes('internship')) {
        const sElite = calculateSalary({ ...inputs, careerStage: 'fresher', CollegeTier: 'Tier 1 (Elite)', Internships: true });
        const sStandard = calculateSalary({ ...inputs, careerStage: 'fresher', CollegeTier: 'Tier 3 (Standard)', Internships: false });
        const diff = sElite - sStandard;
        
        reply = `For freshers (0 experience), pedigree college reputation and prior internships drive the baseline regression model:\n\n` +
                `* **Standard Profile** (Tier 3 College, No Internships): **${formatVal(sStandard, currency)}**\n` +
                `* **Elite Profile** (Tier 1 College, Internship Completed): **${formatVal(sElite, currency)}**\n\n` +
                `**Insight**: A pedigree profile with internship experience unlocks an initial premium of **+${formatVal(diff, currency)}**!`;
      }
      else if (query.includes('skills') || query.includes('paying') || query.includes('learn')) {
        reply = `According to our coefficients, the top paying skills for a *${inputs.JobRole}* are:\n\n` +
                skillRecommendations.map((s, idx) => `${idx + 1}. **${s.skill}**: Adds **+${formatVal(s.value, currency)}**`).join('\n');
      }
      else {
        reply = `I can compare specific brands and profiles dynamically. Try asking me:\n\n` +
                `1. "Compare Google vs TCS"\n` +
                `2. "Amazon vs Paytm comparison"\n` +
                `3. "Compare Tech vs Finance"\n` +
                `4. "What is the starting salary for freshers?"`;
      }
      
      setChatMessages(prev => [...prev, { sender: 'assistant', text: reply }]);
    }, 800);
  };

  // ECharts Configurations
  const getRoleSalaryChartOptions = () => {
    if (!marketStats) return {};
    const roles = Object.keys(marketStats.average_salary_by_role || {});
    const scale = currency === 'USD' ? 1 / 83 : 1;
    const salaries = Object.values(marketStats.average_salary_by_role || {}).map(v => Math.round(v * scale));
    const colors = roles.map(r => r === inputs.JobRole ? '#ef4444' : '#3b82f6');
    
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: roles,
        axisLabel: { rotate: 30, interval: 0, color: theme === 'dark' ? '#fafafa' : '#09090b' },
        axisLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      yAxis: {
        type: 'value',
        axisLabel: { 
          formatter: (v) => currency === 'INR' ? (v / 100000).toFixed(0) + ' L' : '$' + Math.round(v).toLocaleString(),
          color: theme === 'dark' ? '#fafafa' : '#09090b' 
        },
        splitLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      series: [
        {
          name: 'Average Salary',
          type: 'bar',
          data: salaries,
          itemStyle: {
            color: (params) => colors[params.dataIndex],
            borderRadius: [4, 4, 0, 0]
          }
        }
      ]
    };
  };

  const getCompanySalaryChartOptions = () => {
    if (!marketStats) return {};
    const scale = currency === 'USD' ? 1 / 83 : 1;
    
    const sortedData = Object.entries(marketStats.average_salary_by_company || {})
      .map(([comp, val]) => ({ name: comp, value: Math.round(val * scale) }))
      .sort((a, b) => b.value - a.value);
      
    const names = sortedData.map(d => d.name);
    const values = sortedData.map(d => d.value);
    
    const colors = names.map(n => n === inputs.Company ? '#ef4444' : '#a855f7');
    
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '4%', bottom: '25%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: names,
        axisLabel: { rotate: 45, interval: 0, color: theme === 'dark' ? '#fafafa' : '#09090b' },
        axisLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      yAxis: {
        type: 'value',
        axisLabel: { 
          formatter: (v) => currency === 'INR' ? (v / 100000).toFixed(0) + ' L' : '$' + Math.round(v).toLocaleString(),
          color: theme === 'dark' ? '#fafafa' : '#09090b' 
        },
        splitLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      series: [
        {
          name: 'Average Company Salary',
          type: 'bar',
          data: values,
          itemStyle: {
            color: (params) => colors[params.dataIndex],
            borderRadius: [4, 4, 0, 0]
          }
        }
      ]
    };
  };

  const getExperienceChartOptions = () => {
    if (!marketStats) return {};
    const expYears = marketStats.experience_vs_salary?.years || [];
    
    const scale = currency === 'USD' ? 1 / 83 : 1;
    const curveSalaries = (marketStats.experience_vs_salary?.curves[inputs.JobRole] || 
                           marketStats.experience_vs_salary?.curves["General Market"]).map(v => Math.round(v * scale));
    
    const userExp = inputs.careerStage === 'fresher' ? 0.0 : inputs.YearsOfExperience;
    let closestIdx = 0;
    let minDiff = Infinity;
    expYears.forEach((val, idx) => {
      const diff = Math.abs(val - userExp);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });

    const currentDisplaySalary = Math.round(currentPredictedSalary * scale);

    return {
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '10%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: expYears.map(y => `${y} yrs`),
        axisLabel: { color: theme === 'dark' ? '#fafafa' : '#09090b' },
        axisLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      yAxis: {
        type: 'value',
        axisLabel: { 
          formatter: (v) => currency === 'INR' ? (v / 100000).toFixed(0) + ' L' : '$' + Math.round(v).toLocaleString(),
          color: theme === 'dark' ? '#fafafa' : '#09090b' 
        },
        splitLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      series: [
        {
          name: `${inputs.JobRole} Salary Curve`,
          type: 'line',
          data: curveSalaries,
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 3, color: '#10b981' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(16, 185, 129, 0.2)' },
                { offset: 1, color: 'rgba(16, 185, 129, 0)' }
              ]
            }
          }
        },
        {
          name: 'Your Predicted Location',
          type: 'scatter',
          data: [[closestIdx, currentDisplaySalary]],
          symbolSize: 16,
          itemStyle: {
            color: '#ef4444',
            borderColor: '#ffffff',
            borderWidth: 3,
            shadowColor: 'rgba(239, 68, 68, 0.6)',
            shadowBlur: 10
          }
        }
      ]
    };
  };

  const getSkillsChartOptions = () => {
    if (!marketStats) return {};
    const skillStats = marketStats.top_skills_by_coefficients || [];
    const skillNames = skillStats.map(s => s.name).reverse();
    
    const scale = currency === 'USD' ? 1 / 83 : 1;
    const coefficients = skillStats.map(s => Math.round(s.coefficient * scale)).reverse();
    
    return {
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: '3%', right: '6%', bottom: '3%', top: '5%', containLabel: true },
      xAxis: {
        type: 'value',
        axisLabel: { 
          formatter: (v) => currency === 'INR' ? (v / 100000).toFixed(1) + ' L' : '$' + Math.round(v).toLocaleString(), 
          color: theme === 'dark' ? '#fafafa' : '#09090b' 
        },
        splitLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      yAxis: {
        type: 'category',
        data: skillNames,
        axisLabel: { color: theme === 'dark' ? '#fafafa' : '#09090b' },
        axisLine: { lineStyle: { color: theme === 'dark' ? '#1e1e24' : '#e4e4e7' } }
      },
      series: [
        {
          name: 'Salary Premium',
          type: 'bar',
          data: coefficients,
          itemStyle: {
            color: '#a855f7',
            borderRadius: [0, 4, 4, 0]
          }
        }
      ]
    };
  };

  const avgExpPremium = modelData && modelData.coefficients
    ? Math.round(
        (10 * (modelData.coefficients["YearsOfExperience"] || 0) +
         Math.sqrt(10) * (modelData.coefficients["YearsOfExperience_sqrt"] || 0)) / 10
      )
    : 40000;

  const mastersPremium = modelData && modelData.coefficients
    ? Math.round(
        (modelData.coefficients["EducationLevel_Masters"] || 0) -
        (modelData.coefficients["EducationLevel_Bachelors"] || 0)
      )
    : 60000;

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="app-header">
        <div className="app-title">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="logo-svg" style={{ flexShrink: 0 }}>
            <defs>
              <linearGradient id="lightning-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
            <path d="M20 2L6 16H15L12 30L26 14H17L20 2Z" fill="url(#lightning-grad)" stroke="url(#lightning-grad)" strokeWidth="1" strokeLinejoin="round" />
          </svg>
          <span style={{ marginLeft: '0.25rem' }}>PayPulse</span>
        </div>
        <div className="header-controls">
          {/* Currency Toggle */}
          <div className="currency-toggle">
            <button 
              className={`currency-btn ${currency === 'USD' ? 'active' : ''}`}
              onClick={() => setCurrency('USD')}
            >
              USD
            </button>
            <button 
              className={`currency-btn ${currency === 'INR' ? 'active' : ''}`}
              onClick={() => setCurrency('INR')}
            >
              INR
            </button>
          </div>
          {/* Theme Toggle */}
          <button 
            className="btn btn-secondary btn-icon"
            onClick={() => setTheme(prev => prev === 'dark' ? 'light' : 'dark')}
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      {/* KPI Cards Row */}
      <section className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ color: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)' }}>
            <Briefcase size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Market Baseline Salary</span>
            <span className="kpi-value">{formatVal(marketStats?.baseline_average || 680000, currency)}</span>
          </div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
            <TrendingUp size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Average Exp Premium</span>
            <span className="kpi-value">+{formatVal(avgExpPremium, currency)}/yr</span>
          </div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ color: '#a855f7', backgroundColor: 'rgba(168, 85, 247, 0.1)' }}>
            <Sparkles size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Top Skill Premium</span>
            <span className="kpi-value">+{formatVal(marketStats?.top_skills_by_coefficients?.[0]?.coefficient || 120000, currency)}</span>
          </div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-icon-wrapper" style={{ color: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
            <GraduationCap size={22} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Masters Premium</span>
            <span className="kpi-value">+{formatVal(mastersPremium, currency)}</span>
          </div>
        </div>
      </section>

      {/* Navigation Tabs */}
      <nav className="tabs-container">
        <button 
          className={`tab-btn ${activeTab === 'predictor' ? 'active' : ''}`}
          onClick={() => setActiveTab('predictor')}
        >
          <Calculator size={18} />
          <span>Salary Calculator</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'whatif' ? 'active' : ''}`}
          onClick={() => setActiveTab('whatif')}
        >
          <TrendingUp size={18} />
          <span>What-If Planner</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'insights' ? 'active' : ''}`}
          onClick={() => setActiveTab('insights')}
        >
          <ChartIcon size={18} />
          <span>Market Analytics</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'assistant' ? 'active' : ''}`}
          onClick={() => setActiveTab('assistant')}
        >
          <MessageSquare size={18} />
          <span>AI Insight Assistant</span>
        </button>
      </nav>

      {/* Main Content Areas */}
      <main>
        {activeTab === 'predictor' && (
          <div className="split-layout">
            {/* Input Panel */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Calculator size={20} className="text-blue-500" />
                  Configure Professional Profile
                </h3>
                {/* Career Stage Toggle switch */}
                <div style={{ display: 'flex', background: 'var(--border-color)', padding: '2px', borderRadius: '6px' }}>
                  <button 
                    onClick={() => setInputs(prev => ({...prev, careerStage: 'fresher'}))}
                    className="currency-btn"
                    style={{
                      background: inputs.careerStage === 'fresher' ? 'var(--bg-card)' : 'transparent',
                      color: inputs.careerStage === 'fresher' ? 'var(--accent-primary)' : 'var(--text-muted)',
                      padding: '3px 12px', borderRadius: '4px', fontSize: '0.8rem'
                    }}
                  >
                    Fresher
                  </button>
                  <button 
                    onClick={() => setInputs(prev => ({...prev, careerStage: 'experienced'}))}
                    className="currency-btn"
                    style={{
                      background: inputs.careerStage === 'experienced' ? 'var(--bg-card)' : 'transparent',
                      color: inputs.careerStage === 'experienced' ? 'var(--accent-primary)' : 'var(--text-muted)',
                      padding: '3px 12px', borderRadius: '4px', fontSize: '0.8rem'
                    }}
                  >
                    Experienced
                  </button>
                </div>
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                {/* Experience Slider (conditional display) */}
                {inputs.careerStage === 'experienced' ? (
                  <div className="form-group" style={{ gridColumn: 'span 2' }}>
                    <label className="form-label">
                      <span>Years of Professional Experience</span>
                      <span>{inputs.YearsOfExperience} Years</span>
                    </label>
                    <input 
                      type="range" 
                      min="0.5" 
                      max="25" 
                      step="0.5"
                      className="range-slider"
                      value={inputs.YearsOfExperience}
                      onChange={(e) => setInputs(prev => ({...prev, YearsOfExperience: parseFloat(e.target.value)}))}
                    />
                  </div>
                ) : (
                  <div className="form-group" style={{ gridColumn: 'span 2', padding: '0.75rem 1rem', background: 'rgba(59, 130, 246, 0.05)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.15)', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '0.75rem' }}>
                    <Info size={16} className="text-blue-500" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      <strong>Fresher Mode Active</strong>: Experience locked to <strong>0</strong>. Pedigree college tier rating and prior internships completed will drive early-career premium adjustments!
                    </span>
                  </div>
                )}

                {/* College Tier */}
                <div className="form-group">
                  <label className="form-label">
                    <span>College Pedigree / Reputation</span>
                    {inputs.careerStage === 'fresher' && <span style={{ color: 'var(--success)', fontSize: '0.75rem' }}>High fresher weight</span>}
                  </label>
                  <select 
                    className="form-select"
                    value={inputs.CollegeTier}
                    onChange={(e) => setInputs(prev => ({...prev, CollegeTier: e.target.value}))}
                  >
                    {modelData?.categorical_mappings?.CollegeTier.map(tier => (
                      <option key={tier} value={tier}>{tier}</option>
                    ))}
                  </select>
                </div>

                {/* Internship */}
                <div className="form-group">
                  <label className="form-label">Prior Internship Experience</label>
                  <div 
                    onClick={() => setInputs(prev => ({...prev, Internships: !prev.Internships}))}
                    className={`skill-checkbox-card ${inputs.Internships ? 'selected' : ''}`}
                    style={{ height: '46px', marginTop: '1px' }}
                  >
                    <input 
                      type="checkbox" 
                      checked={inputs.Internships}
                      onChange={() => {}} 
                    />
                    <span className="skill-name">Completed Internship</span>
                  </div>
                </div>

                {/* Target Employer dropdown (V4 update) */}
                <div className="form-group">
                  <label className="form-label">Target Employer Brand</label>
                  <select 
                    className="form-select"
                    value={inputs.Company}
                    onChange={(e) => setInputs(prev => ({...prev, Company: e.target.value}))}
                  >
                    {modelData?.categorical_mappings?.Company.map(comp => (
                      <option key={comp} value={comp}>{comp}</option>
                    ))}
                  </select>
                </div>

                {/* Job Role */}
                <div className="form-group">
                  <label className="form-label">Job Role / Designation</label>
                  <select 
                    className="form-select"
                    value={inputs.JobRole}
                    onChange={(e) => setInputs(prev => ({...prev, JobRole: e.target.value}))}
                  >
                    {modelData?.categorical_mappings?.JobRole.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                {/* Education */}
                <div className="form-group">
                  <label className="form-label">Education Level</label>
                  <select 
                    className="form-select"
                    value={inputs.EducationLevel}
                    onChange={(e) => setInputs(prev => ({...prev, EducationLevel: e.target.value}))}
                  >
                    {modelData?.categorical_mappings?.EducationLevel.map(edu => (
                      <option key={edu} value={edu}>{edu}</option>
                    ))}
                  </select>
                </div>

                {/* Industry */}
                <div className="form-group">
                  <label className="form-label">Industry Vertical</label>
                  <select 
                    className="form-select"
                    value={inputs.Industry}
                    onChange={(e) => setInputs(prev => ({...prev, Industry: e.target.value}))}
                  >
                    {modelData?.categorical_mappings?.Industry.map(ind => (
                      <option key={ind} value={ind}>{ind}</option>
                    ))}
                  </select>
                </div>

                {/* Location */}
                <div className="form-group">
                  <label className="form-label">Location Cost Class</label>
                  <select 
                    className="form-select"
                    value={inputs.LocationTier}
                    onChange={(e) => setInputs(prev => ({...prev, LocationTier: e.target.value}))}
                  >
                    {modelData?.categorical_mappings?.LocationTier.map(loc => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>

                {/* Certifications */}
                <div className="form-group">
                  <label className="form-label">Professional Certifications</label>
                  <select 
                    className="form-select"
                    value={inputs.Certifications}
                    onChange={(e) => setInputs(prev => ({...prev, Certifications: parseInt(e.target.value)}))}
                  >
                    {[0, 1, 2, 3, 4, 5].map(num => (
                      <option key={num} value={num}>{num} Certification{num !== 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Skills checklist */}
              <div style={{ marginTop: '1.25rem' }}>
                <label className="form-label">Key Core Skills (Select all that apply)</label>
                <div className="skills-grid">
                  {modelData?.skills.map(s => {
                    const selected = inputs.skills[s];
                    return (
                      <div 
                        key={s} 
                        className={`skill-checkbox-card ${selected ? 'selected' : ''}`}
                        onClick={() => setInputs(prev => ({
                          ...prev,
                          skills: { ...prev.skills, [s]: !prev.skills[s] }
                        }))}
                      >
                        <input 
                          type="checkbox" 
                          checked={selected}
                          onChange={() => {}}
                        />
                        <span className="skill-name">{s}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Results Display Panel */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div className="card salary-dial-container card-glow" style={{ border: '1px solid var(--accent-primary)' }}>
                <span className="salary-label">Estimated Present Market Salary</span>
                <div className="salary-value" style={{ fontSize: currency === 'INR' ? '2.1rem' : '3.0rem' }}>
                  <span>{formatVal(currentPredictedSalary, currency)}</span>
                  <span className="salary-period">/ yr</span>
                </div>
                
                <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Model Confidence: R² = {modelData?.metrics?.r2 || '0.94'}
                </span>
                
                <div className="breakdown-title">Value Attribution Profile</div>
                <div className="breakdown-list">
                  {currentBreakdown.map((item, idx) => {
                    const isPos = item.value >= 0;
                    return (
                      <div key={idx} className="breakdown-item">
                        <span className="breakdown-name">
                          {item.name} 
                          {item.note && <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>{item.note}</span>}
                        </span>
                        <span className={`breakdown-val ${isPos ? 'positive' : 'negative'}`}>
                          {isPos ? '+' : ''}{formatVal(item.value, currency)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Quick Skill Upgrader Recommendation */}
              {skillRecommendations.length > 0 && (
                <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(168, 85, 247, 0.04)', borderColor: 'rgba(168, 85, 247, 0.2)' }}>
                  <div className="kpi-icon-wrapper" style={{ color: '#a855f7', backgroundColor: 'rgba(168, 85, 247, 0.1)', flexShrink: 0 }}>
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: '700' }}>Skills Upskilling Recommendation</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                      Learning <strong>{skillRecommendations[0]?.skill}</strong> is estimated to increase your present market salary by <strong>+{formatVal(skillRecommendations[0]?.value, currency)}</strong>.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'whatif' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <TrendingUp size={20} className="text-emerald-500" />
                What-If Career Growth Planner
              </h3>
              <button 
                className="btn btn-secondary btn-icon"
                onClick={copyCurrentToTarget}
                title="Sync target parameters with your current settings"
                style={{ width: 'auto', padding: '0.5rem 1rem', display: 'flex', gap: '0.5rem', fontSize: '0.85rem' }}
              >
                <Copy size={16} />
                <span>Copy Current Profile</span>
              </button>
            </div>
            
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Compare your current profile parameters side-by-side with a future target profile (e.g. adding experience, learning new skills, earning a masters degree, or switching sectors) to visualize potential salary jumps.
            </p>

            <div className="compare-grid">
              {/* Current Profile */}
              <div className="compare-panel">
                <div className="compare-header">
                  <User size={18} />
                  Current Profile State ({inputs.careerStage})
                </div>

                <div className="form-group">
                  <label className="form-label">Experience: <span>{inputs.careerStage === 'fresher' ? '0' : inputs.YearsOfExperience} Yrs</span></label>
                  {inputs.careerStage === 'experienced' && (
                    <input 
                      type="range" min="0.5" max="25" step="0.5" className="range-slider"
                      value={inputs.YearsOfExperience}
                      onChange={(e) => setInputs(prev => ({...prev, YearsOfExperience: parseFloat(e.target.value)}))}
                    />
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select className="form-select" value={inputs.JobRole} onChange={(e) => setInputs(prev => ({...prev, JobRole: e.target.value}))}>
                      {modelData?.categorical_mappings?.JobRole.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Education</label>
                    <select className="form-select" value={inputs.EducationLevel} onChange={(e) => setInputs(prev => ({...prev, EducationLevel: e.target.value}))}>
                      {modelData?.categorical_mappings?.EducationLevel.map(e => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Industry</label>
                    <select className="form-select" value={inputs.Industry} onChange={(e) => setInputs(prev => ({...prev, Industry: e.target.value}))}>
                      {modelData?.categorical_mappings?.Industry.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employer</label>
                    <select className="form-select" value={inputs.Company} onChange={(e) => setInputs(prev => ({...prev, Company: e.target.value}))}>
                      {modelData?.categorical_mappings?.Company.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">College Tier</label>
                    <select className="form-select" value={inputs.CollegeTier} onChange={(e) => setInputs(prev => ({...prev, CollegeTier: e.target.value}))}>
                      {modelData?.categorical_mappings?.CollegeTier.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <select className="form-select" value={inputs.LocationTier} onChange={(e) => setInputs(prev => ({...prev, LocationTier: e.target.value}))}>
                      {modelData?.categorical_mappings?.LocationTier.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem', background: 'rgba(0,0,0,0.02)', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>CURRENT VALUE</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>{formatVal(currentPredictedSalary, currency)}</span>
                </div>
              </div>

              {/* Target Profile */}
              <div className="compare-panel" style={{ borderColor: 'var(--accent-primary)', borderStyle: 'solid' }}>
                <div className="compare-header" style={{ color: 'var(--accent-primary)' }}>
                  <Sparkles size={18} />
                  Target Profile Target ({targetInputs.careerStage})
                  <div style={{ marginLeft: 'auto', display: 'flex', background: 'var(--border-color)', padding: '1px', borderRadius: '4px' }}>
                    <button 
                      onClick={() => setTargetInputs(prev => ({...prev, careerStage: 'fresher'}))}
                      className="currency-btn"
                      style={{
                        background: targetInputs.careerStage === 'fresher' ? 'var(--bg-card)' : 'transparent',
                        color: targetInputs.careerStage === 'fresher' ? 'var(--accent-primary)' : 'var(--text-muted)',
                        padding: '2px 8px', borderRadius: '3px', fontSize: '0.7rem'
                      }}
                    >
                      Fr
                    </button>
                    <button 
                      onClick={() => setTargetInputs(prev => ({...prev, careerStage: 'experienced'}))}
                      className="currency-btn"
                      style={{
                        background: targetInputs.careerStage === 'experienced' ? 'var(--bg-card)' : 'transparent',
                        color: targetInputs.careerStage === 'experienced' ? 'var(--accent-primary)' : 'var(--text-muted)',
                        padding: '2px 8px', borderRadius: '3px', fontSize: '0.7rem'
                      }}
                    >
                      Exp
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Experience: <span>{targetInputs.careerStage === 'fresher' ? '0' : targetInputs.YearsOfExperience} Yrs</span></label>
                  {targetInputs.careerStage === 'experienced' && (
                    <input 
                      type="range" min="0.5" max="25" step="0.5" className="range-slider"
                      value={targetInputs.YearsOfExperience}
                      onChange={(e) => setTargetInputs(prev => ({...prev, YearsOfExperience: parseFloat(e.target.value)}))}
                    />
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select className="form-select" value={targetInputs.JobRole} onChange={(e) => setTargetInputs(prev => ({...prev, JobRole: e.target.value}))}>
                      {modelData?.categorical_mappings?.JobRole.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Education</label>
                    <select className="form-select" value={targetInputs.EducationLevel} onChange={(e) => setTargetInputs(prev => ({...prev, EducationLevel: e.target.value}))}>
                      {modelData?.categorical_mappings?.EducationLevel.map(e => <option key={e} value={e}>{e}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Industry</label>
                    <select className="form-select" value={targetInputs.Industry} onChange={(e) => setTargetInputs(prev => ({...prev, Industry: e.target.value}))}>
                      {modelData?.categorical_mappings?.Industry.map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Employer</label>
                    <select className="form-select" value={targetInputs.Company} onChange={(e) => setTargetInputs(prev => ({...prev, Company: e.target.value}))}>
                      {modelData?.categorical_mappings?.Company.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">College Tier</label>
                    <select className="form-select" value={targetInputs.CollegeTier} onChange={(e) => setTargetInputs(prev => ({...prev, CollegeTier: e.target.value}))}>
                      {modelData?.categorical_mappings?.CollegeTier.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location</label>
                    <select className="form-select" value={targetInputs.LocationTier} onChange={(e) => setTargetInputs(prev => ({...prev, LocationTier: e.target.value}))}>
                      {modelData?.categorical_mappings?.LocationTier.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>

                {/* target skills customization */}
                <div style={{ marginTop: '1rem' }}>
                  <label className="form-label" style={{ fontSize: '0.8rem' }}>Target Upgraded Skills</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                    {modelData?.skills.map(s => {
                      const selected = targetInputs.skills[s];
                      return (
                        <div 
                          key={s} 
                          className={`skill-checkbox-card ${selected ? 'selected' : ''}`}
                          style={{ padding: '0.3rem 0.6rem', height: 'auto', borderRadius: '4px' }}
                          onClick={() => setTargetInputs(prev => ({
                            ...prev,
                            skills: { ...prev.skills, [s]: !prev.skills[s] }
                          }))}
                        >
                          <input type="checkbox" checked={selected} onChange={() => {}} style={{ width: '12px', height: '12px' }} />
                          <span className="skill-name" style={{ fontSize: '0.75rem' }}>{s}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1rem', background: 'rgba(37,99,235,0.05)', borderRadius: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: 'var(--accent-primary)', fontWeight: 600 }}>TARGET VALUE</span>
                  <span style={{ fontSize: '1.4rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{formatVal(targetPredictedSalary, currency)}</span>
                </div>
              </div>
            </div>

            {/* Gap Analysis Summary */}
            {targetPredictedSalary > currentPredictedSalary ? (
              <div className="gap-alert">
                <span className="gap-icon">📈</span>
                <div className="gap-info">
                  <span className="gap-title">Estimated Salary Increment: +{formatVal(targetPredictedSalary - currentPredictedSalary, currency)}</span>
                  <span className="gap-desc">
                    By gaining {targetInputs.careerStage !== inputs.careerStage ? 'professional workforce experience' : ''} 
                    {targetInputs.careerStage === 'experienced' && inputs.careerStage === 'experienced' && targetInputs.YearsOfExperience - inputs.YearsOfExperience > 0 ? `${targetInputs.YearsOfExperience - inputs.YearsOfExperience} extra years of experience` : ''} 
                    {targetInputs.EducationLevel !== inputs.EducationLevel ? `, raising your education to ${targetInputs.EducationLevel}` : ''}
                    {targetInputs.Industry !== inputs.Industry ? `, shifting to the ${targetInputs.Industry} industry` : ''} 
                    {targetInputs.Company !== inputs.Company ? `, transitioning to ${targetInputs.Company}` : ''}
                    and acquiring your target skills, you can unlock a higher pay standard!
                  </span>
                </div>
              </div>
            ) : (
              <div className="gap-alert neutral">
                <span className="gap-icon">⚖️</span>
                <div className="gap-info">
                  <span className="gap-title">Estimated Salary Deviation is Neutral or Negative</span>
                  <span className="gap-desc">
                    Make sure the target profile holds higher credentials, more years of experience, or aligns with higher-paying roles/industries to create a positive salary target growth!
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'insights' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {/* Selection Alert */}
            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', border: '1px solid var(--accent-primary)', background: 'rgba(37, 99, 235, 0.03)' }}>
              <Info size={20} className="text-blue-500" style={{ flexShrink: 0 }} />
              <p style={{ fontSize: '0.875rem' }}>
                Charts are linked to your Calculator selections. Currently displaying benchmarks for the job designation: <strong className="text-blue-500">{inputs.JobRole}</strong> at <strong className="text-blue-500">{inputs.Company}</strong>.
              </p>
            </div>

            {/* Chart 2: Experience Line */}
            <div className="card">
              <h4 style={{ fontSize: '1.05rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ChartIcon size={18} className="text-emerald-500" />
                Salary Experience Growth Curve - {inputs.JobRole}
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                The <strong style={{ color: '#ef4444' }}>Red Pulsing Dot</strong> shows your current predicted placement based on active experience, skills, and education variables.
              </p>
              <div style={{ height: '350px' }}>
                <ReactECharts 
                  option={getExperienceChartOptions()} 
                  style={{ height: '100%', width: '100%' }}
                  theme={theme === 'dark' ? 'dark' : ''}
                />
              </div>
            </div>

            {/* Chart 4: Company Salary (V4 new visualization) */}
            <div className="card">
              <h4 style={{ fontSize: '1.05rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ChartIcon size={18} className="text-purple-500" />
                Average Salaries by Employer Brand (Benchmark)
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                The <strong style={{ color: '#ef4444' }}>Red Column</strong> represents your selected target employer ({inputs.Company}) compared to other organizations.
              </p>
              <div style={{ height: '380px' }}>
                <ReactECharts 
                  option={getCompanySalaryChartOptions()} 
                  style={{ height: '100%', width: '100%' }}
                  theme={theme === 'dark' ? 'dark' : ''}
                />
              </div>
            </div>

            {/* Chart 1: Role Salary */}
            <div className="card">
              <h4 style={{ fontSize: '1.05rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ChartIcon size={18} className="text-blue-500" />
                Average Salaries by Designation (Benchmark)
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                The <strong style={{ color: '#ef4444' }}>Red Column</strong> represents your selected designation ({inputs.JobRole}) compared to other roles.
              </p>
              <div style={{ height: '350px' }}>
                <ReactECharts 
                  option={getRoleSalaryChartOptions()} 
                  style={{ height: '100%', width: '100%' }}
                  theme={theme === 'dark' ? 'dark' : ''}
                />
              </div>
            </div>

            {/* Chart 3: Skill Premiums */}
            <div className="card">
              <h4 style={{ fontSize: '1.05rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <ChartIcon size={18} className="text-orange-500" />
                Market Skill Coefficients (Salary Incremental Value)
              </h4>
              <div style={{ height: '400px' }}>
                <ReactECharts 
                  option={getSkillsChartOptions()} 
                  style={{ height: '100%', width: '100%' }}
                  theme={theme === 'dark' ? 'dark' : ''}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'assistant' && (
          <div className="card">
            <h3 style={{ fontSize: '1.25rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <MessageSquare size={20} className="text-purple-500" />
              Dynamic ML Insights Assistant
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              Ask questions directly based on the regression model parameters and dataset statistics.
            </p>

            <div className="ai-assistant-wrapper">
              <div className="chat-messages">
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`message-bubble ${msg.sender}`}>
                    {msg.sender === 'assistant' ? (
                      <div style={{ whiteSpace: 'pre-line' }}>{msg.text}</div>
                    ) : (
                      msg.text
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Preset suggestion questions */}
              <div style={{ padding: '0.75rem 1rem 0 1rem', borderLeft: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)', backgroundColor: 'rgba(0,0,0,0.01)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>DYNAMIC BRAND & BENCHMARK QUESTIONS:</span>
                <div className="chat-suggestions">
                  <div className="suggestion-chip" onClick={() => handleSendMessage("Compare Google vs TCS")}>Google vs TCS</div>
                  <div className="suggestion-chip" onClick={() => handleSendMessage("Compare Amazon vs Razorpay")}>Amazon vs Razorpay</div>
                  <div className="suggestion-chip" onClick={() => handleSendMessage("Compare Masters vs Bachelors")}>Masters vs Bachelors</div>
                  <div className="suggestion-chip" onClick={() => handleSendMessage("What is the starting salary for freshers?")}>Pedigree Fresher Salary</div>
                </div>
              </div>

              <div className="chat-input-row">
                <input 
                  type="text" 
                  className="chat-input"
                  placeholder="Ask a question (e.g. Compare Google vs TCS)..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage(); }}
                />
                <button className="chat-send-btn" onClick={() => handleSendMessage()}>
                  <ArrowRight size={20} />
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
