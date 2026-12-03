import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, 
  Check,
  Shield,
  Zap,
  TrendingUp,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  Calculator,
  FileText,
  DollarSign,
  ChevronRight,
  Facebook,
  Linkedin,
  Twitter,
  Youtube,
} from 'lucide-react';
import { useState } from 'react';

export function LandingPage() {
  const navigate = useNavigate();
  const [loanAmount, setLoanAmount] = useState(500000);
  const [repaymentFrequency, setRepaymentFrequency] = useState<'daily' | 'weekly'>('daily');
  const [repaymentPeriod, setRepaymentPeriod] = useState(30);

  // Calculate loan details
  const calculateLoan = () => {
    if (repaymentFrequency === 'daily') {
      const dailyRate = 0.00625; // 0.625% per day
      const totalInterest = loanAmount * dailyRate * repaymentPeriod;
      const totalRepayment = loanAmount + totalInterest;
      const dailyPayment = totalRepayment / repaymentPeriod;
      
      return {
        principal: loanAmount,
        interest: totalInterest,
        total: totalRepayment,
        payment: dailyPayment,
        period: `${repaymentPeriod} days`,
        frequency: 'Daily',
      };
    } else {
      const weeks = Math.ceil(repaymentPeriod / 7);
      const totalInterest = loanAmount * 0.25; // 25% total
      const totalRepayment = loanAmount + totalInterest;
      const weeklyPayment = totalRepayment / weeks;
      
      return {
        principal: loanAmount,
        interest: totalInterest,
        total: totalRepayment,
        payment: weeklyPayment,
        period: `${weeks} weeks`,
        frequency: 'Weekly',
      };
    }
  };

  const loan = calculateLoan();

  const Logo = () => (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-blue-800 rounded flex items-center justify-center relative overflow-hidden">
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 9 L22 16 L16 16 L10 16 Z" fill="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M8 17.5 Q16 15 24 17.5" stroke="white" strokeWidth="1.2" fill="none" strokeLinecap="round"/>
        </svg>
      </div>
      <div>
        <span className="text-xl font-bold text-gray-900">Vertical Capital</span>
        <span className="text-xs text-gray-500 block -mt-1">Lending Company</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-xl border-b border-gray-100 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 sm:h-20">
            <Logo />
            <div className="hidden lg:flex items-center gap-6 xl:gap-8">
              <a href="#home" className="text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors">Home</a>
              <a href="#loans" className="text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors">Our Loans</a>
              <a href="#how-it-works" className="text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors">How It Works</a>
              <a href="#about" className="text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors">About Us</a>
              <a href="#faqs" className="text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors">FAQs</a>
              <a href="#contact" className="text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors">Contact</a>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => navigate('/login')}
                className="px-3 sm:px-6 py-2 text-xs sm:text-sm font-semibold text-gray-700 hover:text-emerald-600 transition-colors"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/login')}
                className="px-3 sm:px-6 py-2 sm:py-2.5 bg-emerald-600 text-white rounded-lg font-semibold text-xs sm:text-sm hover:bg-emerald-700 transition-all shadow-sm hover:shadow-md flex items-center gap-1 sm:gap-2"
              >
                <span>Apply</span>
                <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden">
        {/* Premium Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900">
          {/* Animated gradient orbs */}
          <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
          <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
          
          {/* Grid pattern overlay */}
          <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24 relative">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left Content */}
            <div className="text-white">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 sm:mb-6 leading-tight">
                Capital That Moves<br />
                Your Business <span className="text-emerald-400">Forward.</span>
              </h1>
              <p className="text-base sm:text-lg lg:text-xl text-blue-100 mb-6 sm:mb-8 leading-relaxed">
                Get flexible, collateral-free financing designed to help your small or medium-sized business grow.
              </p>
              
              {/* Features */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-3 sm:px-4 py-2 sm:py-3">
                  <Check className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-medium">No Collateral Required</span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-3 sm:px-4 py-2 sm:py-3">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-medium">Flexible Repayment</span>
                </div>
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-lg px-3 sm:px-4 py-2 sm:py-3">
                  <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-400 flex-shrink-0" />
                  <span className="text-xs sm:text-sm font-medium">Support Business Growth</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                <button
                  onClick={() => navigate('/login')}
                  className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-emerald-600 text-white rounded-lg font-bold text-base sm:text-lg hover:bg-emerald-700 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                  Apply for a Business Loan
                  <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
                <button
                  onClick={() => document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' })}
                  className="w-full sm:w-auto px-6 sm:px-8 py-3 sm:py-4 bg-white/10 backdrop-blur-sm border border-white/30 text-white rounded-lg font-bold text-base sm:text-lg hover:bg-white/20 transition-all flex items-center justify-center gap-2"
                >
                  <Calculator className="w-4 h-4 sm:w-5 sm:h-5" />
                  Calculate Your Loan
                </button>
              </div>
            </div>

            {/* Right Image Placeholder */}
            <div className="hidden lg:block">
              <div className="bg-gradient-to-br from-emerald-500/20 to-blue-500/20 rounded-3xl p-8 backdrop-blur-sm border border-white/10 shadow-2xl">
                <div className="bg-white/10 rounded-2xl aspect-[4/3] flex items-center justify-center backdrop-blur-sm">
                  <div className="text-center">
                    <div className="text-6xl mb-4">👩🏾‍💼</div>
                    <p className="text-lg font-semibold text-white/90">Grow Your<br/>Business Today</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Calculator Section */}
      <section id="calculator" className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-emerald-50 via-teal-50 to-blue-50 -mt-16 sm:-mt-20 relative z-10">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white/80 backdrop-blur-xl rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-12 border border-gray-100">
            <div className="text-center mb-6 sm:mb-8">
              <div className="inline-block px-3 sm:px-4 py-1.5 sm:py-2 bg-emerald-100 text-emerald-700 rounded-full text-xs sm:text-sm font-bold mb-3 sm:mb-4">
                LOAN CALCULATOR
              </div>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
                Calculate your business loan
              </h2>
              <p className="text-sm sm:text-base text-gray-600">See your estimated repayment before you apply.</p>
            </div>

            <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
              {/* Input Section */}
              <div className="space-y-6 sm:space-y-8">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 sm:mb-4">
                    How much do you need?
                  </label>
                  <div className="text-3xl sm:text-4xl font-bold text-emerald-600 mb-3 sm:mb-4">
                    ₦{loanAmount.toLocaleString()}
                  </div>
                  <input
                    type="range"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(Number(e.target.value))}
                    min="50000"
                    max="10000000"
                    step="50000"
                    className="w-full h-2 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                  />
                  <div className="flex justify-between text-xs sm:text-sm text-gray-500 mt-2">
                    <span>₦50,000</span>
                    <span>₦10,000,000</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 sm:mb-4">
                    Repayment Frequency
                  </label>
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <button
                      onClick={() => setRepaymentFrequency('daily')}
                      className={`py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-semibold text-sm sm:text-base transition-all ${
                        repaymentFrequency === 'daily'
                          ? 'bg-emerald-600 text-white shadow-lg'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Daily
                    </button>
                    <button
                      onClick={() => setRepaymentFrequency('weekly')}
                      className={`py-2.5 sm:py-3 px-4 sm:px-6 rounded-xl font-semibold text-sm sm:text-base transition-all ${
                        repaymentFrequency === 'weekly'
                          ? 'bg-emerald-600 text-white shadow-lg'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      Weekly
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3 sm:mb-4">
                    Repayment Period
                  </label>
                  <select
                    value={repaymentPeriod}
                    onChange={(e) => setRepaymentPeriod(Number(e.target.value))}
                    className="w-full py-2.5 sm:py-3 px-4 sm:px-6 border-2 border-gray-200 rounded-xl font-semibold text-sm sm:text-base focus:border-emerald-500 focus:outline-none"
                  >
                    <option value={30}>30 Days</option>
                    <option value={60}>60 Days</option>
                    <option value={90}>90 Days</option>
                  </select>
                </div>
              </div>

              {/* Results Section */}
              <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden">
                {/* Decorative pattern */}
                <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]"></div>
                
                <div className="relative">
                  <h3 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">Estimated Repayment</h3>
                
                  <div className="space-y-6">
                    <div>
                      <div className="text-sm opacity-90 mb-1">Principal</div>
                      <div className="text-2xl font-bold">₦{loan.principal.toLocaleString()}</div>
                    </div>

                    <div>
                      <div className="text-sm opacity-90 mb-1">Interest</div>
                      <div className="text-2xl font-bold">₦{loan.interest.toLocaleString()}</div>
                    </div>

                    <div className="border-t border-white/20 pt-6">
                      <div className="text-sm opacity-90 mb-1">Installments</div>
                      <div className="text-xl mb-2">{repaymentPeriod} x {loan.frequency}</div>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6">
                      <div className="text-sm opacity-90 mb-2">Total Repayment</div>
                      <div className="text-5xl font-bold">₦{loan.total.toLocaleString()}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate('/login')}
                    className="w-full mt-8 py-4 bg-white text-emerald-700 font-bold text-lg rounded-xl hover:shadow-xl transition-all flex items-center justify-center gap-2"
                  >
                    Apply Now
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Why Choose Vertical Capital?
            </h2>
            <p className="text-xl text-gray-600">Simple. Flexible. Reliable.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: <Shield className="w-10 h-10" />,
                title: 'Collateral-Free Loans',
                description: 'Get the funds you need without putting up property.',
              },
              {
                icon: <Zap className="w-10 h-10" />,
                title: 'Fast & Easy Application',
                description: 'Apply online in minutes with minimal paperwork.',
              },
              {
                icon: <Calendar className="w-10 h-10" />,
                title: 'Flexible Repayment',
                description: 'Daily or weekly options that fit your cash flow.',
              },
              {
                icon: <TrendingUp className="w-10 h-10" />,
                title: 'Support for Business Growth',
                description: 'Your success is our priority and mission.',
              },
            ].map((feature, idx) => (
              <div key={idx} className="text-center group hover:transform hover:-translate-y-2 transition-all">
                <div className="w-20 h-20 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-2xl flex items-center justify-center mx-auto mb-6 text-emerald-600 group-hover:shadow-lg transition-shadow">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Loan Solutions */}
      <section id="loans" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Our Loan Solutions
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              Explore flexible options designed to fit your business needs.
            </p>
            <button className="px-6 py-3 border-2 border-emerald-600 text-emerald-600 rounded-lg font-semibold hover:bg-emerald-50 transition-all flex items-center gap-2">
              View All Loans
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                title: 'Working Capital Loan',
                description: 'Fund your business\' working capital needs.',
                image: '📦',
              },
              {
                title: 'Business Expansion Loan',
                description: 'Take your business to the next level.',
                image: '🚀',
              },
              {
                title: 'Inventory Financing',
                description: 'Stock up and serve more customers.',
                image: '📊',
              },
            ].map((loan, idx) => (
              <div key={idx} className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow group">
                <div className="bg-gradient-to-br from-blue-900 to-blue-800 h-48 flex items-center justify-center text-6xl">
                  {loan.image}
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{loan.title}</h3>
                  <p className="text-gray-600 mb-4">{loan.description}</p>
                  <button className="text-emerald-600 font-semibold flex items-center gap-2 group-hover:gap-3 transition-all">
                    Learn More
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              How It Works
            </h2>
            <p className="text-xl text-gray-600">
              Get access to business capital in four simple steps.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              {
                step: '1',
                icon: <FileText className="w-8 h-8" />,
                title: 'Complete Application',
                description: 'Fill out our simple application form.',
              },
              {
                step: '2',
                icon: <CheckCircle2 className="w-8 h-8" />,
                title: 'Complete Verification',
                description: 'We verify your business details.',
              },
              {
                step: '3',
                icon: <Check className="w-8 h-8" />,
                title: 'Get Approved',
                description: 'Receive a quick decision on your loan.',
              },
              {
                step: '4',
                icon: <DollarSign className="w-8 h-8" />,
                title: 'Receive Funds',
                description: 'Money is deposited into your account.',
              },
            ].map((item, idx) => (
              <div key={idx} className="text-center relative">
                {idx < 3 && (
                  <div className="hidden md:block absolute top-16 left-1/2 w-full h-0.5 bg-gray-200 -z-10" />
                )}
                <div className="relative">
                  <div className="w-16 h-16 bg-emerald-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-6 shadow-lg">
                    {item.step}
                  </div>
                  <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-4">
                    {item.icon}
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{item.title}</h3>
                  <p className="text-gray-600 text-sm">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonial */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-r from-blue-900 to-blue-800 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="text-6xl mb-6">"</div>
              <p className="text-2xl lg:text-3xl font-medium mb-8 leading-relaxed">
                Vertical Capital helped me restock my store without collateral. The repayment process is easy.
              </p>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center text-3xl">
                  👨🏾‍💼
                </div>
                <div>
                  <div className="font-bold text-lg">Business Owner</div>
                  <div className="text-blue-200">Lagos, Nigeria</div>
                </div>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-3xl p-12 border border-white/20">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold mb-2">Trusted by Thousands</h3>
                <p className="text-blue-200">of Nigerian Businesses</p>
              </div>
              <div className="grid grid-cols-3 gap-8 text-center">
                <div>
                  <div className="text-4xl font-bold mb-2">10K+</div>
                  <div className="text-sm text-blue-200">Businesses Funded</div>
                </div>
                <div>
                  <div className="text-4xl font-bold mb-2">99%</div>
                  <div className="text-sm text-blue-200">Customer Satisfaction</div>
                </div>
                <div>
                  <div className="text-4xl font-bold mb-2">24/7</div>
                  <div className="text-sm text-blue-200">Support</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Business We Support */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Businesses We Support
            </h2>
            <p className="text-xl text-gray-600 mb-8">
              From retail to services, we support a wide range of small and medium businesses.
            </p>
            <button className="px-6 py-3 border-2 border-emerald-600 text-emerald-600 rounded-lg font-semibold hover:bg-emerald-50 transition-all flex items-center gap-2">
              See All Sectors
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
            {[
              { name: 'Retail & Trade', emoji: '🛍️' },
              { name: 'Hospitality & Food', emoji: '🍽️' },
              { name: 'Fashion & Lifestyle', emoji: '👔' },
              { name: 'Electronics & Gadgets', emoji: '📱' },
              { name: 'Manufacturing', emoji: '🏭' },
            ].map((sector, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-8 text-center hover:shadow-lg transition-all group cursor-pointer">
                <div className="text-5xl mb-4 group-hover:scale-110 transition-transform">{sector.emoji}</div>
                <h3 className="font-bold text-gray-900">{sector.name}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-xl text-gray-600">
              Find answers to common questions about Vertical Capital.
            </p>
          </div>

          <div className="space-y-6">
            {[
              {
                q: 'What is Vertical Capital?',
                a: 'Vertical Capital is a leading business lending company providing flexible, collateral-free loans to small and medium enterprises in Nigeria.',
              },
              {
                q: 'What can I apply?',
                a: 'You can apply online through our website or mobile app. The application process takes just a few minutes.',
              },
              {
                q: 'Do I need collateral?',
                a: 'No, our loans are collateral-free. We believe in supporting your business without requiring property as security.',
              },
              {
                q: 'How fast can my application work?',
                a: 'Most applications are processed within 24-48 hours. Once approved, funds are disbursed to your account quickly.',
              },
            ].map((faq, idx) => (
              <details key={idx} className="group bg-gray-50 rounded-2xl p-6 hover:bg-gray-100 transition-colors">
                <summary className="flex justify-between items-center cursor-pointer list-none">
                  <span className="font-bold text-gray-900 text-lg">{faq.q}</span>
                  <span className="text-emerald-600 text-2xl group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="mt-4 text-gray-600 leading-relaxed">{faq.a}</p>
              </details>
            ))}
          </div>

          <div className="text-center mt-12">
            <button className="px-8 py-3 border-2 border-emerald-600 text-emerald-600 rounded-lg font-semibold hover:bg-emerald-50 transition-all">
              View All FAQs
            </button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-emerald-600 to-teal-700 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-br from-emerald-500 to-teal-600 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-8">
            <TrendingUp className="w-10 h-10" />
          </div>
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            Your Next Business<br />
            Chapter Starts Here.
          </h2>
          <p className="text-xl text-emerald-100 mb-10 leading-relaxed">
            Take the next step towards growing your business.<br />
            We're here to support you every step of the way.
          </p>
          <button
            onClick={() => navigate('/login')}
            className="px-12 py-5 bg-white text-emerald-700 rounded-xl font-bold text-xl hover:shadow-2xl transition-all inline-flex items-center gap-3"
          >
            Apply for a Loan Today
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-gray-900 text-white py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <Logo />
              <p className="text-gray-400 mt-6 leading-relaxed">
                Capital That Moves Your Business Forward.
              </p>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-6">Quick Links</h4>
              <ul className="space-y-3">
                <li><a href="#home" className="text-gray-400 hover:text-white transition-colors">Home</a></li>
                <li><a href="#loans" className="text-gray-400 hover:text-white transition-colors">Our Loans</a></li>
                <li><a href="#how-it-works" className="text-gray-400 hover:text-white transition-colors">How It Works</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-6">Resources</h4>
              <ul className="space-y-3">
                <li><a href="#faqs" className="text-gray-400 hover:text-white transition-colors">FAQs</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white transition-colors">Podcast</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white transition-colors">Blog</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-lg mb-6">Contact Us</h4>
              <ul className="space-y-3 text-gray-400">
                <li className="flex items-start gap-2">
                  <Phone className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>+234 070 100 0000</span>
                </li>
                <li className="flex items-start gap-2">
                  <Mail className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <span>hello@verticalcapital.ng</span>
                </li>
              </ul>
              <div className="flex gap-4 mt-6">
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors">
                  <Facebook className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors">
                  <Linkedin className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors">
                  <Twitter className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-gray-700 transition-colors">
                  <Youtube className="w-5 h-5" />
                </a>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-gray-400 text-sm">
            <p>© 2025 Vertical Capital. All rights reserved.</p>
            <p>Licensed and regulated by CBN</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
