import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Check,
  Clock,
  Shield,
  Zap,
  TrendingUp,
  Phone,
  Mail,
  Calendar,
  Users,
  CheckCircle2,
  Calculator,
  BarChart3,
  Lock,
  Smartphone,
  Globe,
  Award,
  Star,
  Building2,
  TrendingDown,
  FileCheck,
  Layers,
  Activity,
  Briefcase,
} from 'lucide-react';
import { useState, useEffect } from 'react';

export function LandingPage() {
  const navigate = useNavigate();
  const [loanAmount, setLoanAmount] = useState(50000);
  const [loanType, setLoanType] = useState<'daily' | 'weekly'>('daily');
  const [scrolled, setScrolled] = useState(false);
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-rotate testimonials
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Calculate loan details
  const calculateLoan = () => {
    if (loanType === 'daily') {
      const totalInterest = loanAmount * 0.15;
      const totalRepayment = loanAmount + totalInterest;
      const dailyPayment = totalRepayment / 24;
      
      return {
        principal: loanAmount,
        interest: totalInterest,
        total: totalRepayment,
        payment: dailyPayment,
        period: '24 days',
        frequency: 'Daily',
        rate: '0.625%',
      };
    } else {
      const totalInterest = loanAmount * 0.25;
      const totalRepayment = loanAmount + totalInterest;
      const weeklyPayment = totalRepayment / 8;
      
      return {
        principal: loanAmount,
        interest: totalInterest,
        total: totalRepayment,
        payment: weeklyPayment,
        period: '8 weeks',
        frequency: 'Weekly',
        rate: '0.446%',
      };
    }
  };

  const loan = calculateLoan();

  const Logo = () => (
    <div className="w-10 h-10 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 rounded-lg flex items-center justify-center relative overflow-hidden shadow-lg transform transition-transform hover:scale-105">
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 11 L27 20 L20 20 L13 20 Z" fill="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M10 22 Q20 19 30 22" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      </svg>
      <div className="absolute inset-0 bg-gradient-to-t from-white/10 to-transparent"></div>
    </div>
  );

  const testimonials = [
    {
      name: 'Chinedu Okafor',
      business: 'Okafor Textiles, Lagos',
      image: '👨🏾‍💼',
      rating: 5,
      text: 'Vertical Capital transformed my business. I got ₦500,000 in just 3 hours and expanded to two new locations within months.',
    },
    {
      name: 'Amina Yusuf',
      business: 'Beauty Essentials, Abuja',
      image: '👩🏾',
      rating: 5,
      text: 'The daily repayment plan works perfectly for my retail business. No stress, no hidden charges. Highly recommended!',
    },
    {
      name: 'Emeka Nwosu',
      business: 'TechPro Solutions, PH',
      image: '👨🏾',
      rating: 5,
      text: 'Professional service from start to finish. The online portal makes tracking repayments so easy. Best lending company in Nigeria.',
    },
  ];

  const platformFeatures = [
    {
      icon: BarChart3,
      title: 'Real-time Analytics',
      description: 'Track all metrics with live dashboards and insights',
    },
    {
      icon: Users,
      title: 'Customer 360° View',
      description: 'Complete customer profiles with loan history',
    },
    {
      icon: Activity,
      title: 'Automated Workflows',
      description: 'Streamlined approval and disbursement processes',
    },
    {
      icon: Shield,
      title: 'Role-Based Access',
      description: 'Secure permissions for compliance and control',
    },
    {
      icon: FileCheck,
      title: 'Compliance Tracking',
      description: 'Built-in audit trails and regulatory compliance',
    },
    {
      icon: Smartphone,
      title: 'Mobile-First Design',
      description: 'Optimized for field officers on the go',
    },
  ];

  const techStack = [
    { name: 'React', category: 'Frontend' },
    { name: 'TypeScript', category: 'Language' },
    { name: 'NestJS', category: 'Backend' },
    { name: 'Prisma', category: 'ORM' },
    { name: 'MySQL', category: 'Database' },
    { name: 'Paystack', category: 'Payments' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      {/* Navigation */}
      <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-white/95 backdrop-blur-xl shadow-lg' 
          : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <Logo />
              <div>
                <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent group-hover:from-blue-700 group-hover:to-indigo-700 transition-all">
                  Vertical Capital
                </span>
                <span className="text-xs text-gray-600 font-medium block -mt-1">Lending & Operations Platform</span>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <a href="#features" className="text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors hidden lg:block">
                Features
              </a>
              <a href="#platform" className="text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors hidden lg:block">
                Platform
              </a>
              <a href="#calculator" className="text-sm font-semibold text-gray-700 hover:text-blue-600 transition-colors hidden sm:block">
                Calculator
              </a>
              <button
                onClick={() => navigate('/login')}
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full font-semibold text-sm hover:shadow-lg hover:shadow-blue-500/30 transition-all transform hover:-translate-y-0.5"
              >
                Portal Login
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-20 right-10 w-72 h-72 bg-blue-500/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 left-10 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-700"></div>
        </div>

        <div className="max-w-6xl mx-auto text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 text-blue-700 rounded-full text-sm font-semibold mb-8 shadow-sm animate-fade-in">
            <Award className="w-4 h-4" />
            <span>CBN Licensed • Enterprise-Grade Platform</span>
          </div>
          
          <h1 className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-extrabold mb-8 leading-tight">
            <span className="bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 bg-clip-text text-transparent">
              Lending Platform
            </span>
            <br />
            <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Built for Scale
            </span>
          </h1>
          
          <p className="text-xl lg:text-2xl text-gray-600 mb-10 leading-relaxed max-w-3xl mx-auto">
            Complete loan and operations management system powering{' '}
            <span className="font-bold text-blue-600">₦2.4B+</span> in disbursements with{' '}
            <span className="font-bold text-blue-600">real-time analytics</span>,{' '}
            <span className="font-bold text-blue-600">automated workflows</span>, and{' '}
            <span className="font-bold text-blue-600">enterprise security</span>
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto group inline-flex items-center justify-center gap-3 px-10 py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full font-bold text-lg hover:shadow-2xl hover:shadow-blue-500/40 transition-all transform hover:-translate-y-1"
            >
              Access Platform
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => document.getElementById('platform')?.scrollIntoView({ behavior: 'smooth' })}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-10 py-5 bg-white border-2 border-gray-200 text-gray-900 rounded-full font-bold text-lg hover:border-blue-300 hover:shadow-xl transition-all"
            >
              <Layers className="w-5 h-5" />
              View Demo
            </button>
          </div>

          {/* Trust Indicators with Icons */}
          <div className="flex flex-wrap justify-center items-center gap-6 lg:gap-10">
            {[
              { icon: Shield, text: 'CBN Licensed', color: 'emerald' },
              { icon: Clock, text: '2-4 Hour Approval', color: 'blue' },
              { icon: CheckCircle2, text: '5,000+ Customers', color: 'purple' },
              { icon: Lock, text: 'Bank-Grade Security', color: 'orange' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl shadow-sm border border-gray-100">
                  <Icon className={`w-5 h-5 text-${item.color}-600`} />
                  <span className="text-sm font-semibold text-gray-700">{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Features Showcase */}
      <section id="platform" className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-full text-sm font-semibold mb-6">
              <Briefcase className="w-4 h-4" />
              Enterprise Platform
            </div>
            <h2 className="text-4xl lg:text-5xl xl:text-6xl font-extrabold mb-6">
              <span className="bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                Production-Ready Lending System
              </span>
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              A comprehensive full-stack application built with modern technologies, handling end-to-end loan operations from customer onboarding to collections
            </p>
          </div>

          {/* Platform Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
            {platformFeatures.map((feature, idx) => {
              const Icon = feature.icon;
              return (
                <div
                  key={idx}
                  className="group bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-2xl hover:border-blue-200 transition-all duration-300 transform hover:-translate-y-2"
                >
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                    <Icon className="w-7 h-7 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{feature.description}</p>
                </div>
              );
            })}
          </div>

          {/* Technology Stack */}
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-3xl p-12 text-white">
            <div className="text-center mb-12">
              <h3 className="text-3xl font-bold mb-4">Built With Modern Technologies</h3>
              <p className="text-gray-300">Production-grade tech stack for reliability and scalability</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
              {techStack.map((tech, idx) => (
                <div key={idx} className="bg-white/5 backdrop-blur-sm rounded-xl p-6 text-center border border-white/10 hover:bg-white/10 transition-all">
                  <div className="text-2xl font-bold mb-2">{tech.name}</div>
                  <div className="text-sm text-gray-400">{tech.category}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/5 [mask-image:linear-gradient(0deg,transparent,black)]"></div>
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-extrabold mb-6">
              Impact at Scale
            </h2>
            <p className="text-xl text-blue-100">
              Real numbers from production deployment
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            {[
              { value: '₦2.4B+', label: 'Total Disbursed', icon: TrendingUp },
              { value: '5,000+', label: 'Active Customers', icon: Users },
              { value: '15,000+', label: 'Loans Processed', icon: FileCheck },
              { value: '98.5%', label: 'Collection Rate', icon: TrendingDown },
            ].map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="text-center group">
                  <Icon className="w-10 h-10 mx-auto mb-4 opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                  <div className="text-5xl lg:text-6xl font-extrabold mb-3 bg-gradient-to-br from-white to-blue-100 bg-clip-text text-transparent">
                    {stat.value}
                  </div>
                  <div className="text-blue-100 font-semibold text-lg">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-6">
              Trusted by Nigerian Businesses
            </h2>
            <p className="text-xl text-gray-600">
              Real feedback from customers growing with Vertical Capital
            </p>
          </div>

          <div className="relative">
            <div className="bg-gradient-to-br from-gray-50 to-white rounded-3xl p-10 lg:p-16 shadow-xl border border-gray-100">
              <div className="flex items-center gap-6 mb-8">
                <div className="text-6xl">{testimonials[activeTestimonial].image}</div>
                <div>
                  <div className="flex gap-1 mb-2">
                    {[...Array(testimonials[activeTestimonial].rating)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <h4 className="text-2xl font-bold text-gray-900">{testimonials[activeTestimonial].name}</h4>
                  <p className="text-gray-600 font-medium">{testimonials[activeTestimonial].business}</p>
                </div>
              </div>
              <p className="text-xl text-gray-700 leading-relaxed italic">
                "{testimonials[activeTestimonial].text}"
              </p>
            </div>

            {/* Testimonial Navigation */}
            <div className="flex justify-center gap-3 mt-8">
              {testimonials.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveTestimonial(idx)}
                  className={`w-3 h-3 rounded-full transition-all ${
                    idx === activeTestimonial 
                      ? 'bg-blue-600 w-8' 
                      : 'bg-gray-300 hover:bg-gray-400'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Loan Calculator (Enhanced) */}
      <section id="calculator" className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-blue-100 rounded-full text-sm font-semibold text-blue-700 mb-6 shadow-sm">
              <Calculator className="w-4 h-4" />
              Loan Calculator
            </div>
            <h2 className="text-4xl lg:text-5xl font-extrabold text-gray-900 mb-6">
              Calculate Your Repayment
            </h2>
            <p className="text-xl text-gray-600">
              Transparent pricing with no hidden fees
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl overflow-hidden border border-gray-100">
            <div className="grid lg:grid-cols-2">
              {/* Input Section */}
              <div className="p-10 space-y-8">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-4">
                    Loan Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-500 text-2xl font-bold">₦</span>
                    <input
                      type="number"
                      value={loanAmount}
                      onChange={(e) => setLoanAmount(Number(e.target.value))}
                      min="10000"
                      max="5000000"
                      step="10000"
                      className="w-full pl-14 pr-6 py-5 text-3xl font-bold border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                  </div>
                  <input
                    type="range"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(Number(e.target.value))}
                    min="10000"
                    max="5000000"
                    step="10000"
                    className="w-full mt-6 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  <div className="flex justify-between text-sm text-gray-500 mt-3 font-medium">
                    <span>₦10,000</span>
                    <span>₦5,000,000</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-4">
                    Loan Type
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setLoanType('daily')}
                      className={`py-5 px-6 rounded-2xl font-bold transition-all transform ${
                        loanType === 'daily'
                          ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-xl scale-105'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Daily
                      <span className="block text-sm mt-2 font-normal opacity-90">0.625% per day</span>
                    </button>
                    <button
                      onClick={() => setLoanType('weekly')}
                      className={`py-5 px-6 rounded-2xl font-bold transition-all transform ${
                        loanType === 'weekly'
                          ? 'bg-gradient-to-br from-purple-600 to-pink-600 text-white shadow-xl scale-105'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Weekly
                      <span className="block text-sm mt-2 font-normal opacity-90">0.446% per day</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Results Section */}
              <div className={`p-10 text-white relative overflow-hidden ${
                loanType === 'daily' 
                  ? 'bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700' 
                  : 'bg-gradient-to-br from-purple-600 via-purple-700 to-pink-700'
              }`}>
                <div className="absolute inset-0 bg-grid-white/5"></div>
                <div className="relative z-10">
                  <h3 className="text-2xl font-bold mb-8 flex items-center gap-3">
                    <FileCheck className="w-6 h-6" />
                    Your Loan Summary
                  </h3>
                  
                  <div className="space-y-5">
                    <div className="flex justify-between items-center pb-5 border-b border-white/20">
                      <span className="text-sm opacity-90 font-medium">Principal Amount</span>
                      <span className="text-2xl font-bold">₦{loan.principal.toLocaleString()}</span>
                    </div>
                    
                    <div className="flex justify-between items-center pb-5 border-b border-white/20">
                      <span className="text-sm opacity-90 font-medium">Interest ({loanType === 'daily' ? '15%' : '25%'})</span>
                      <span className="text-2xl font-bold">₦{loan.interest.toLocaleString()}</span>
                    </div>
                    
                    <div className="flex justify-between items-center pb-5 border-b border-white/20">
                      <span className="text-sm opacity-90 font-medium">Total Repayment</span>
                      <span className="text-3xl font-bold">₦{loan.total.toLocaleString()}</span>
                    </div>
                    
                    <div className="bg-white/15 backdrop-blur-lg rounded-2xl p-6 mt-6 border border-white/20">
                      <div className="text-sm opacity-90 mb-2 font-medium">{loan.frequency} Payment</div>
                      <div className="text-4xl font-extrabold mb-2">
                        ₦{loan.payment.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                      <div className="text-sm opacity-80">for {loan.period}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate('/login')}
                    className="w-full mt-8 py-5 bg-white text-blue-700 font-bold text-lg rounded-2xl hover:shadow-2xl transition-all transform hover:-translate-y-1"
                  >
                    Apply for This Loan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-gray-900 via-blue-900 to-indigo-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/5"></div>
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="inline-block p-3 bg-white/10 backdrop-blur-sm rounded-2xl mb-8">
            <Building2 className="w-16 h-16" />
          </div>
          <h2 className="text-4xl lg:text-6xl font-extrabold mb-8">
            Ready to Transform Your Business?
          </h2>
          <p className="text-xl lg:text-2xl text-blue-100 mb-12 leading-relaxed">
            Join thousands of Nigerian businesses growing with our platform.<br />
            Apply now and get approved in hours.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <button
              onClick={() => navigate('/login')}
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 px-12 py-6 bg-white text-blue-900 rounded-full font-bold text-xl hover:shadow-2xl hover:shadow-white/30 transition-all transform hover:-translate-y-1"
            >
              Access Platform
              <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>
            <a
              href="tel:+2347046625678"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-12 py-6 border-2 border-white/30 backdrop-blur-sm text-white rounded-full font-bold text-xl hover:bg-white/10 transition-all"
            >
              <Phone className="w-6 h-6" />
              Call Now
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                <Logo />
                <div>
                  <span className="text-2xl font-bold">Vertical Capital</span>
                  <span className="text-sm text-gray-400 block -mt-1">Lending & Operations Platform</span>
                </div>
              </div>
              <p className="text-gray-400 leading-relaxed mb-6 max-w-md">
                Enterprise-grade loan and operations management system built with modern technologies. Licensed by CBN • RC 1954615
              </p>
              <div className="flex gap-4">
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer">
                  <Globe className="w-5 h-5" />
                </div>
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer">
                  <Mail className="w-5 h-5" />
                </div>
                <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer">
                  <Phone className="w-5 h-5" />
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider mb-6">Platform</h4>
              <ul className="space-y-4">
                <li><button onClick={() => navigate('/login')} className="text-gray-400 hover:text-white transition-colors">Login</button></li>
                <li><a href="#features" className="text-gray-400 hover:text-white transition-colors">Features</a></li>
                <li><a href="#calculator" className="text-gray-400 hover:text-white transition-colors">Calculator</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider mb-6">Contact</h4>
              <ul className="space-y-4 text-gray-400">
                <li className="flex items-start gap-3">
                  <Phone className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>+234 070 4662 5678</span>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>support@verticalcapital.ng</span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>32 Femi Killa, Okota, Lagos, Nigeria</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-gray-400 text-sm">
              © 2026 Vertical Capital Nigeria Limited. All rights reserved.
            </p>
            <div className="flex gap-8 text-sm">
              <a href="#" className="text-gray-400 hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">Terms of Service</a>
              <a href="#" className="text-gray-400 hover:text-white transition-colors">Cookie Policy</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
