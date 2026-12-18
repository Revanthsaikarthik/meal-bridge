import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Layout from "../components/Layout";
import "../styles/About.css";

const About = () => {
    const navigate = useNavigate();
    const { user } = useSelector(state => state.user);
    const [animatedStats, setAnimatedStats] = useState({
        meals: 0,
        ngos: 0,
        donors: 0,
        cities: 0
    });
    const [isVisible, setIsVisible] = useState({});

    const missionRef = useRef();
    const statsRef = useRef();
    const howItWorksRef = useRef();
    const featuresRef = useRef();
    const benefitsRef = useRef();
    const impactRef = useRef();

    const missionStats = [
        { number: "10,000+", label: "Meals Donated", key: "meals", target: 10000 },
        { number: "500+", label: "Verified NGOs", key: "ngos", target: 500 },
        { number: "2,000+", label: "Generous Donors", key: "donors", target: 2000 },
        { number: "50+", label: "Cities Covered", key: "cities", target: 50 }
    ];

    const howItWorks = [
        {
            step: "01",
            title: "Search by City",
            description: "Donors search for their city to find local NGOs accepting food donations",
            icon: "🔍",
            color: "#3B82F6"
        },
        {
            step: "02",
            title: "Choose NGO",
            description: "Select from verified NGOs in your area that match your donation needs",
            icon: "🏢",
            color: "#10B981"
        },
        {
            step: "03",
            title: "Schedule Donation",
            description: "Arrange pickup time and provide details about your food donation",
            icon: "📅",
            color: "#F59E0B"
        },
        {
            step: "04",
            title: "NGO Collects",
            description: "The chosen NGO collects the food from your specified location",
            icon: "🚚",
            color: "#EF4444"
        }
    ];

    const features = [
        {
            icon: "🗺️",
            title: "City-Based Search",
            description: "Quickly find NGOs in your city with our intuitive location-based search",
            gradient: "from-blue-500 to-cyan-500"
        },
        {
            icon: "✅",
            title: "Verified NGOs",
            description: "All partner NGOs are thoroughly verified for credibility and food safety standards",
            gradient: "from-green-500 to-emerald-500"
        },
        {
            icon: "⚡",
            title: "Quick Matching",
            description: "Instant connection between donors and NGOs in the same geographic area",
            gradient: "from-purple-500 to-pink-500"
        },
        {
            icon: "🛡️",
            title: "Safe Donations",
            description: "Secure platform ensuring safe and hygienic food handling procedures",
            gradient: "from-orange-500 to-red-500"
        },
        {
            icon: "🏆",
            title: "Reward Points",
            description: "Earn reward points for every successful donation that can be redeemed for various benefits",
            gradient: "from-yellow-500 to-amber-500"
        },
        {
            icon: "📱",
            title: "Real-time Tracking",
            description: "Track your donation status and impact in real-time through our platform",
            gradient: "from-indigo-500 to-purple-500"
        }
    ];

    const donationBenefits = [
        {
            title: "For Donors",
            points: [
                "Easy city-based NGO discovery",
                "Reduce food waste responsibly",
                "Tax benefits available",
                "Make immediate local impact",
                "Earn reward points"
            ],
            icon: "🙋‍♂️",
            gradient: "from-blue-500 to-cyan-500"
        },
        {
            title: "For NGOs",
            points: [
                "Connect with local donors",
                "Receive quality food donations",
                "Expand community reach",
                "Streamlined pickup coordination",
                "Digital impact tracking"
            ],
            icon: "🏢",
            gradient: "from-green-500 to-emerald-500"
        },
        {
            title: "For Communities",
            points: [
                "Access to nutritious food",
                "Reduced food insecurity",
                "Stronger local networks",
                "Environmental sustainability",
                "Community empowerment"
            ],
            icon: "👨‍👩‍👧‍👦",
            gradient: "from-purple-500 to-pink-500"
        }
    ];

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    setIsVisible(prev => ({
                        ...prev,
                        [entry.target.id]: true
                    }));
                    
                    if (entry.target.id === 'stats-section') {
                        missionStats.forEach((stat, index) => {
                            setTimeout(() => {
                                setAnimatedStats(prev => ({
                                    ...prev,
                                    [stat.key]: stat.target
                                }));
                            }, index * 300);
                        });
                    }
                }
            });
        }, { threshold: 0.3 });

        const sections = [
            { ref: missionRef, id: 'mission-section' },
            { ref: statsRef, id: 'stats-section' },
            { ref: howItWorksRef, id: 'how-it-works-section' },
            { ref: featuresRef, id: 'features-section' },
            { ref: benefitsRef, id: 'benefits-section' },
            { ref: impactRef, id: 'impact-section' }
        ];

        sections.forEach(({ ref, id }) => {
            if (ref.current) {
                ref.current.id = id;
                observer.observe(ref.current);
            }
        });

        return () => observer.disconnect();
    }, []);

    const handleBecomeDonor = () => {
        navigate('/');
    };

    const handleRegisterNGO = () => {
        navigate('/apply-ngo');
    };

    const AnimatedCounter = ({ value, suffix = "+" }) => {
        const [count, setCount] = useState(0);
        
        useEffect(() => {
            if (isVisible['stats-section']) {
                const duration = 2000;
                const steps = 60;
                const increment = value / steps;
                let current = 0;
                
                const timer = setInterval(() => {
                    current += increment;
                    if (current >= value) {
                        setCount(value);
                        clearInterval(timer);
                    } else {
                        setCount(Math.floor(current));
                    }
                }, duration / steps);
                
                return () => clearInterval(timer);
            }
        }, [value, isVisible['stats-section']]);
        
        return <span>{count}{suffix}</span>;
    };

    const isSectionVisible = (sectionId) => isVisible[sectionId];

    return (
        <Layout>
            <div className="about-page">
                {/* Enhanced Hero Section */}
                <section className="hero-section">
                    <div className="hero-background">
                        <div className="hero-pattern"></div>
                    </div>
                    <div className="hero-content">
                        <h1 className="hero-title">
                            About <span className="gradient-text">MEAL-BRIDGE</span>
                        </h1>
                        <p className="hero-subtitle">
                            Connecting Local Food Donors with Verified NGOs - One City at a Time
                        </p>
                        <div className="hero-stats">
                            <div className="stat-preview">
                                <span className="stat-preview-number">10K+</span>
                                <span className="stat-preview-label">Meals Served</span>
                            </div>
                            <div className="stat-preview">
                                <span className="stat-preview-number">500+</span>
                                <span className="stat-preview-label">NGO Partners</span>
                            </div>
                            <div className="stat-preview">
                                <span className="stat-preview-number">50+</span>
                                <span className="stat-preview-label">Cities</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Mission Statement */}
                <section ref={missionRef} className="section-container section-white">
                    <div className={`text-center ${isSectionVisible('mission-section') ? 'fade-in-up' : ''}`}>
                        <div className="mission-icon">🌉</div>
                        <h2 className="section-title">Our Mission</h2>
                        <p className="section-description">
                            MEAL-BRIDGE creates meaningful connections between food donors and local NGOs through 
                            our city-based matching system. We make it simple for you to find the right organization 
                            in your area and donate surplus food efficiently, ensuring it reaches those who need it most.
                        </p>
                    </div>
                </section>

                {/* Stats Section */}
                <section ref={statsRef} className="section-container section-accent">
                    <div className={`text-center ${isSectionVisible('stats-section') ? 'fade-in-up' : ''}`}>
                        <h2 className="section-title-white">Making an Impact</h2>
                    </div>
                    <div className="stats-grid">
                        {missionStats.map((stat, index) => (
                            <div 
                                key={index} 
                                className={`stat-item ${isSectionVisible('stats-section') ? 'scale-in' : ''}`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className="stat-number">
                                    {isSectionVisible('stats-section') ? <AnimatedCounter value={stat.target} /> : "0"}
                                </div>
                                <div className="stat-label">{stat.label}</div>
                                <div className="stat-bar">
                                    <div 
                                        className="stat-progress"
                                        style={{ 
                                            width: isSectionVisible('stats-section') ? '100%' : '0%',
                                            transition: `width 1s ease ${index * 0.1}s`
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* How It Works */}
                <section ref={howItWorksRef} className="section-container section-gray">
                    <h2 className={`section-title text-center ${isSectionVisible('how-it-works-section') ? 'fade-in-up' : ''}`}>
                        How MEAL-BRIDGE Works
                    </h2>
                    <div className="how-it-works-grid">
                        {howItWorks.map((step, index) => (
                            <div 
                                key={index} 
                                className={`step-item ${isSectionVisible('how-it-works-section') ? 'fade-in-up' : ''}`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className="step-header">
                                    <div 
                                        className="step-circle"
                                        style={{ backgroundColor: step.color }}
                                    >
                                        {step.step}
                                    </div>
                                    <div className="step-icon">{step.icon}</div>
                                </div>
                                <h3 className="step-title">{step.title}</h3>
                                <p className="step-description">{step.description}</p>
                                <div className="step-connector">
                                    {index < howItWorks.length - 1 && (
                                        <div className="connector-line"></div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Features */}
                <section ref={featuresRef} className="section-container section-white">
                    <h2 className={`section-title text-center ${isSectionVisible('features-section') ? 'fade-in-up' : ''}`}>
                        Why Choose MEAL-BRIDGE
                    </h2>
                    <div className="features-grid">
                        {features.map((feature, index) => (
                            <div 
                                key={index} 
                                className={`feature-card ${isSectionVisible('features-section') ? 'fade-in-up' : ''}`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className={`feature-icon gradient-bg ${feature.gradient}`}>
                                    {feature.icon}
                                </div>
                                <h3 className="feature-title">{feature.title}</h3>
                                <p className="feature-description">{feature.description}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Benefits */}
                <section ref={benefitsRef} className="section-container section-gray">
                    <h2 className={`section-title text-center ${isSectionVisible('benefits-section') ? 'fade-in-up' : ''}`}>
                        Benefits for Everyone
                    </h2>
                    <div className="benefits-grid">
                        {donationBenefits.map((benefit, index) => (
                            <div 
                                key={index} 
                                className={`benefit-card ${isSectionVisible('benefits-section') ? 'fade-in-up' : ''}`}
                                style={{ animationDelay: `${index * 0.1}s` }}
                            >
                                <div className={`benefit-icon gradient-bg ${benefit.gradient}`}>
                                    {benefit.icon}
                                </div>
                                <h3 className="benefit-title">{benefit.title}</h3>
                                <ul className="benefit-list">
                                    {benefit.points.map((point, pointIndex) => (
                                        <li 
                                            key={pointIndex} 
                                            className="benefit-point"
                                            style={{ 
                                                opacity: isSectionVisible('benefits-section') ? 1 : 0,
                                                transform: isSectionVisible('benefits-section') ? 'translateX(0)' : 'translateX(-20px)',
                                                transition: `all 0.3s ease ${index * 0.1 + pointIndex * 0.05}s`
                                            }}
                                        >
                                            {point}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Impact Section */}
                <section ref={impactRef} className="section-container section-green">
                    <div className={`text-center ${isSectionVisible('impact-section') ? 'fade-in-up' : ''}`}>
                        <h2 className="section-title-white">Join the Movement Against Hunger</h2>
                        <div>
                            <p className="section-description-white">
                                Every meal donated through MEAL-BRIDGE not only feeds someone in need but also 
                                contributes to environmental sustainability by reducing food waste in your local community.
                            </p>
                            <p className="section-description-white">
                                Together, we can create cities where no food goes to waste while no one goes hungry.
                            </p>
                        </div>
                    </div>
                </section>

                {/* CTA Section — visible only for guests or donors */}
                {(!user || (!user?.isAdmin && !user?.isNGO)) && (
                <section className="section-container section-white">
                    <div className="text-center">
                    <h2 className="section-title">Ready to Make a Difference?</h2>
                    <p className="section-description">
                        Join thousands of donors and NGOs making an impact in their local communities.
                    </p>
                    <div className="cta-buttons">
                        {user ? (
                        <>
                            <button 
                            className="btn-primary"
                            onClick={handleBecomeDonor}
                            >
                            Start Donating
                            </button>
                            <button 
                            className="btn-secondary"
                            onClick={handleRegisterNGO}
                            >
                            Register as NGO
                            </button>
                        </>
                        ) : (
                        <>
                            <button 
                            className="btn-primary"
                            onClick={() => navigate('/login')}
                            >
                            Login to Get Started
                            </button>
                            <button 
                            className="btn-secondary"
                            onClick={() => navigate('/register')}
                            >
                            Create Account
                            </button>
                        </>
                        )}
                    </div>
                    </div>
                </section>
                )}

            </div>
        </Layout>
    );
};

export default About;