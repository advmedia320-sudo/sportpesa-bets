'use client'

import { Search, Menu, ShoppingCart, Check, ArrowLeft, Eye, EyeOff } from 'lucide-react'
import { useState, useEffect } from 'react'


export default function Page() {
  const [activeTab, setActiveTab] = useState('sports')
  const [activeSport, setActiveSport] = useState('football')
  const [activeFilter, setActiveFilter] = useState('HIGHLIGHTS')
  const [currentSlide, setCurrentSlide] = useState(0)
  const [authError, setAuthError] = useState('')
  
  // Bottom sheet and modal states
  const [showAuthSheet, setShowAuthSheet] = useState(true)
  const [authStep, setAuthStep] = useState(1) // 1 = options, 2 = login form, 3 = register form
  const [authType, setAuthType] = useState(null) // 'login' or 'register'
  const [showDepositModal, setShowDepositModal] = useState(false)
  const [depositStep, setDepositStep] = useState(1) // 1 = form, 2 = loading, 3 = success
  const [balance, setBalance] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [loggedInPhone, setLoggedInPhone] = useState('')
  const [pollInterval, setPollInterval] = useState(null)
  const [paymentStartTime, setPaymentStartTime] = useState(null)
  
  // Form fields
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [depositAmount, setDepositAmount] = useState('100')
  const [depositPhoneNumber, setDepositPhoneNumber] = useState('')

  const sports = [
    { id: 'football', name: 'Football' },
    { id: 'efootball', name: 'eFootball' },
    { id: 'basketball', name: 'Basketball' },
    { id: 'tennis', name: 'Tennis' },
    { id: 'rugby', name: 'Rugby Union' },
  ]

  const filters = ['HIGHLIGHTS', 'POPULAR', 'COUNTRIES', 'TODAY', 'UPCOMING']

  const banners = [
    { image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/81795653-4173-4c05-85e7-85c16f24b9c3-2NOXpDLrqTwdPhF0klfcaUhUgLuvrb.jpg' },
    { image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ed4b2640-28a5-4128-99f9-385f70cf4b18-RLRJ5aFcf5pSaCkAYvqBTRjo2tNXw0.jpg' },
    { image: 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/759c2f16-e842-4e5c-adc4-08cb0a810dc3-rtecjiUxQ03aFi3r0FqynUzqYQI5sA.jpg' },
  ]

  // Auto-rotate carousel every 3.5s
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % banners.length)
    }, 3500)
    return () => clearInterval(interval)
  }, [banners.length])

  // Handle auth form submit
  const handleAuthSubmit = () => {
    // Phone validation
    const cleanPhone = phone.trim()
    const isValid = /^(07\d{8}|2547\d{8}|7\d{8})$/.test(cleanPhone)
    if (!isValid) {
      setAuthError('Please enter a valid Safaricom number e.g. 0712345678')
      return
    }

    setAuthError('')
    const savedPhone = phone
    setLoggedInPhone(phone)
    setShowAuthSheet(false)
    setAuthStep(1)
    setAuthType(null)
    setName('')
    setPhone('')
    setPassword('')
    setShowPassword(false)
    // Auto-open deposit modal
    setTimeout(() => {
      setDepositPhoneNumber(savedPhone)
      setShowDepositModal(true)
      setDepositStep(1)
    }, 300)
  }
  const handleBackToOptions = () => {
    setAuthError('') // ADD
    setAuthStep(1)
    setAuthType(null)
    setName('')
    setPhone('')
    setPassword('')
    setShowPassword(false)
  }

  const handleSwitchToLogin = () => {
    setAuthError('') // ADD
    setAuthType('login')
    setAuthStep(2)
    setName('')
    setPhone('')
    setPassword('')
    setShowPassword(false)
  }

  const handleSwitchToRegister = () => {
    setAuthError('') // ADD
    setAuthType('register')
    setAuthStep(3)
    setName('')
    setPhone('')
    setPassword('')
    setShowPassword(false)
  }

  // Handle M-Pesa payment
  const handleMPesaPayment = async () => {
    setPaymentError('')
    setDepositStep(2)
    setPaymentStartTime(Date.now())
    
    try {
      // Get phone number from input field
      let formattedPhone = depositPhoneNumber.trim()
      
      if (!formattedPhone) {
        setPaymentError('Please enter a phone number.')
        setDepositStep(1)
        return
      }

      // Format phone number
      if (formattedPhone.startsWith('0')) {
        formattedPhone = '254' + formattedPhone.slice(1)
      } else if (formattedPhone.startsWith('+254')) {
        formattedPhone = formattedPhone.slice(1)
      }

      const externalRef = `deposit-${Date.now()}`
      const amount = parseInt(depositAmount) || 100

      // Make PayHero API call
const response = await fetch('/api/payhero', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          amount: amount,
          phone_number: formattedPhone,
          channel_id: 6391,
          provider: 'm-pesa',
          external_ref: externalRef,
          callback_url: 'https://sportpesacom.vercel.app/api/payhero/callback'
        })
      })

      const postData = await response.json()
      console.log('POST DATA:', postData)

      if (!postData.success) {
        setPaymentError('Failed to send STK push. Please try again.')
        setDepositStep(1)
        return
      }

      // Use reference from POST response
      const paymentReference = postData.reference
const startTime = Date.now()

      // Poll immediately once
      const pollCheck = async () => {
        try {
          const statusResponse = await fetch(`/api/payhero?reference=${paymentReference}`)
          const statusData = await statusResponse.json()
          console.log('POLL RESPONSE:', JSON.stringify(statusData))
          return statusData?.status
        } catch (err) {
          console.log('Polling error:', err)
          return null
        }
      }

      pollCheck()

      const interval = setInterval(async () => {
        const elapsedTime = Date.now() - startTime

        if (elapsedTime > 60000) {
          clearInterval(interval)
          setPollInterval(null)
          setPaymentError('Request timed out. Please try again.')
          setDepositStep(1)
          return
        }

        const status = await pollCheck()

        if (status === 'SUCCESS') {
          clearInterval(interval)
          setPollInterval(null)
          setBalance(prev => prev + parseInt(depositAmount) + 300)
          setDepositStep(3)
          setTimeout(() => {
            setShowDepositModal(false)
            setDepositStep(1)
          }, 2000)
        } else if (status === 'FAILED') {
          clearInterval(interval)
          setPollInterval(null)
          setPaymentError('Payment failed. Please try again.')
          setDepositStep(1)
        }
      }, 1000)

      setPollInterval(interval)

    } catch (err) {
      console.log('Payment error:', err)
      setPaymentError('Failed to send STK push. Please try again.')
      setDepositStep(1)
    }
  } 
  // Handle deposit success confirmation
  const handleDepositConfirm = () => {
    if (pollInterval) {
      clearInterval(pollInterval)
      setPollInterval(null)
    }
    setShowDepositModal(false)
    setDepositStep(1)
    setPaymentError('')
  }

  return (
    <div className="flex flex-col bg-[#0f1419] overflow-hidden" style={{ height: '100dvh' }}>
      {/* Header Section - Fixed */}
      <header className="bg-[#0f1419] border-b border-[#1f2937] flex-shrink-0">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-3 py-3">
          <button className="text-white p-1">
            <Menu size={24} />
          </button>

          <h1 className="text-2xl font-bold text-white">SportPesa</h1>

          <div className="flex items-center gap-2">
            <button className="text-white p-1">
              <Search size={20} />
            </button>
            <span className="text-[10px] text-gray-400 font-semibold">SEARCH</span>
          </div>
        </div>

        {/* Betslip */}
        <div className="flex items-center justify-end px-3 py-2 bg-[#1a2231] gap-2">
          <ShoppingCart size={18} className="text-white" />
          {balance > 0 ? (
            <span className="text-xs font-bold text-green-400">KSH {balance}</span>
          ) : (
            <>
              <span className="bg-[#0099cc] text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold">
                0
              </span>
              <span className="text-xs text-gray-300 font-semibold">BETSLIP</span>
            </>
          )}
        </div>

        {/* Main Navigation */}
        <div className="flex overflow-x-auto gap-0 border-t border-[#1f2937]">
          {['Sports', 'Live', 'Aviator', 'Casino', 'Virtuals'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab.toLowerCase())}
              className={`px-4 py-3 whitespace-nowrap font-semibold text-sm transition ${
                activeTab === tab.toLowerCase()
                  ? 'bg-[#0d7a94] text-white border-b-2 border-white'
                  : 'text-[#7a8a99] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Sports Sub-Navigation */}
        {activeTab === 'sports' && (
          <div className="flex overflow-x-auto gap-0 border-t border-[#1f2937]">
            {sports.map((sport) => (
              <button
                key={sport.id}
                onClick={() => setActiveSport(sport.id)}
                className={`px-3 py-3 flex flex-col items-center gap-1 font-semibold text-xs whitespace-nowrap transition border-b-2 ${
                  activeSport === sport.id
                    ? 'border-[#e91e8c] text-white'
                    : 'border-transparent text-[#7a8a99] hover:text-white'
                }`}
              >
                <div className="w-6 h-6 rounded-full bg-[#1f2937] flex items-center justify-center text-[10px]">
                  {sport.id === 'football' && '⚽'}
                  {sport.id === 'efootball' && '📺'}
                  {sport.id === 'basketball' && '🏀'}
                  {sport.id === 'tennis' && '🎾'}
                  {sport.id === 'rugby' && '🏉'}
                </div>
                <span>{sport.name}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Filter Tabs - Fixed */}
      <div className="flex overflow-x-auto gap-6 px-4 py-3 bg-[#0f1419] border-b border-[#1f2937] flex-shrink-0">
        {filters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`text-xs font-semibold transition pb-2 border-b-2 whitespace-nowrap ${
              activeFilter === filter
                ? 'border-white text-white'
                : 'border-transparent text-[#7a8a99] hover:text-gray-400'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Carousel Banner - Fixed Height */}
      <div className="w-full px-2 py-3 flex-shrink-0">
        <div className="relative w-full overflow-hidden rounded-lg">
          {/* Carousel Container */}
          <div className="relative w-full" style={{ height: '180px' }}>
            {banners.map((banner, idx) => (
              <img
                key={idx}
                src={banner.image}
                alt={`Banner ${idx + 1}`}
                className="absolute inset-0 w-full h-full object-cover transition-all duration-500 ease-in-out"
                style={{
                  opacity: idx === currentSlide ? 1 : 0,
                  transform: `translateX(${(idx - currentSlide) * 100}%)`,
                  visibility: idx === currentSlide ? 'visible' : 'hidden',
                }}
              />
            ))}
          </div>

          {/* Dot Indicators */}
          <div className="flex justify-center gap-1.5 mt-3">
            {banners.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlide(idx)}
                className={`rounded-full transition-all ${
                  idx === currentSlide
                    ? 'w-1.5 h-1.5 bg-white'
                    : 'w-1.5 h-1.5 bg-gray-500'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Content - Flex:1 with Internal Scroll */}
      <div className="flex-1 overflow-y-auto bg-[#0f1419] px-4 py-6">
        {/* Football Betting Odds Section */}
        {/* Header with Icons */}
        <div className="flex items-center justify-between bg-[#1a2231] rounded-2xl px-4 py-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚽</span>
            <h2 className="text-white font-black text-sm">FOOTBALL BETTING ODDS</h2>
          </div>
          <div className="flex items-center gap-2 text-[#7a8a99]">
            <button className="p-1 hover:bg-[#2a3544] rounded transition text-xs">⊞</button>
            <button className="p-1 hover:bg-[#2a3544] rounded transition text-xs">≡</button>
            <button className="p-1 hover:bg-[#2a3544] rounded transition text-xs">🏆</button>
            <button className="p-1 hover:bg-[#2a3544] rounded transition text-xs">?</button>
          </div>
        </div>

        {/* Odds Cards */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {['1.20', '1.50', '1.80'].map((odd, idx) => (
            <div
              key={idx}
              className="bg-[#1a2231] border border-[#2a3544] rounded-xl px-3 py-6 text-center hover:border-[#0099cc] transition cursor-pointer"
            >
              <p className="text-[#7a8a99] text-xs font-semibold mb-1">Odds under:</p>
              <p className="text-white text-2xl font-black">{odd}</p>
            </div>
          ))}
        </div>

        {/* Match Info */}
        <div className="flex items-center justify-between text-xs text-[#7a8a99] mb-4">
          <span>09/06/26 - 20:00 | ID: 4903</span>
          <span className="flex items-center gap-1">
            <span className="text-orange-500 font-bold">⚡</span>
            <span className="text-orange-500 font-bold text-xs">BOOST</span>
          </span>
        </div>

        {/* Auth Buttons - Fixed to Bottom */}
        <div className="grid grid-cols-2 gap-2 pb-4">
          <button className="bg-[#1a3544] border border-[#0099cc] text-white font-black text-xs py-3 rounded-lg hover:bg-[#1a5f7a] transition">
            LOGIN
          </button>
          <button className="bg-[#0099cc] text-white font-black text-xs py-3 rounded-lg hover:bg-[#00b8e6] transition">
            REGISTER
          </button>
        </div>
      </div>

      {/* Floating Chat Bubble - Teardrop Shape */}
      <div 
        className="fixed z-50 shadow-lg hover:shadow-[0_0_30px_rgba(0,178,214,0.6)] transition"
        style={{
          bottom: '80px',
          right: '16px',
          width: '60px',
          height: '60px'
        }}
      >
        <button 
          className="w-full h-full flex items-center justify-center"
          style={{
            backgroundColor: '#00B2D6',
            borderRadius: '50% 50% 50% 0',
            transform: 'rotate(-45deg)',
            boxShadow: 'inherit'
          }}
        >
          <img 
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/sp%20logo-ccJwIcAQRYnvlX6yIsKbfRohiAuqCs.png"
            alt="SportPesa logo"
            style={{
              width: '35px',
              height: '35px',
              objectFit: 'contain',
              borderRadius: '50%',
              transform: 'rotate(45deg)'
            }}
          />
        </button>
      </div>

      {/* Dark Backdrop for Bottom Sheet */}
      {showAuthSheet && (
        <div className="fixed inset-0 bg-black/70 z-40 w-screen h-screen" />
      )}

      {/* Auth Bottom Sheet */}
      {showAuthSheet && (
        <div
          className="fixed bottom-0 left-0 right-0 z-50 w-screen bg-[#0F1E33] overflow-y-auto"
          style={{ 
            borderRadius: '20px 20px 0 0',
            maxHeight: '85dvh',
            transform: showAuthSheet ? 'translateY(0)' : 'translateY(100%)',
            willChange: 'transform',
            transition: 'transform 0.3s ease-out',
            paddingBottom: 'env(safe-area-inset-bottom)'
          }}
        >
          {/* Drag Handle Bar */}
          <div className="flex justify-center py-3">
            <div
              style={{
                width: '40px',
                height: '4px',
                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                borderRadius: '2px'
              }}
            />
          </div>

          <div style={{ padding: '0 24px 24px 24px' }}>
            {authStep === 1 ? (
              /* Step 1: Options Screen */
              <>
                <div className="flex flex-col items-center" style={{ marginBottom: '24px' }}>
                  <div
                    style={{
                      width: '60px',
                      height: '60px',
                      marginBottom: '12px',
                      filter: 'drop-shadow(0 0 20px rgba(0, 194, 255, 0.4))'
                    }}
                  >
                    <img 
                      src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/sp%20logo-ccJwIcAQRYnvlX6yIsKbfRohiAuqCs.png"
                      alt="SportPesa"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </div>
                  <p style={{ color: '#9CA3AF', fontSize: '13px', letterSpacing: '1px', textAlign: 'center' }}>
                    Kenya&apos;s #1 Betting Site
                  </p>
                </div>
                
                <div style={{ 
                  height: '1px', 
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  marginBottom: '24px'
                }} />
                
                <p style={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  fontSize: '14px',
                  textAlign: 'center',
                  marginBottom: '24px'
                }}>
                  Welcome! Please login or create an account to continue
                </p>
                
                <button
                  onClick={handleSwitchToRegister}
                  className="w-full text-white font-bold transition"
                  style={{
                    height: '48px',
                    backgroundColor: '#00C2FF',
                    borderRadius: '8px',
                    marginBottom: '12px',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: 700
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#00d9ff'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#00C2FF'}
                >
                  REGISTER
                </button>

                <button
                  onClick={handleSwitchToLogin}
                  className="w-full text-white font-bold transition"
                  style={{
                    height: '48px',
                    backgroundColor: 'transparent',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: 700,
                    marginBottom: '24px'
                  }}
                  onMouseEnter={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.4)'}
                  onMouseLeave={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.2)'}
                >
                  LOGIN
                </button>

                <p style={{
                  color: '#9CA3AF',
                  fontSize: '11px',
                  textAlign: 'center',
                  marginTop: '12px'
                }}>
                  By continuing you agree to our Terms & Conditions
                </p>
              </>
            ) : authStep === 2 ? (
              /* Step 2: Login Form */
              <>
                <button
                  onClick={handleBackToOptions}
                  className="mb-4 hover:text-white transition"
                  style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', fontSize: '20px' }}
                >
                  ←
                </button>
                
                <h2 style={{ color: 'white', fontSize: '22px', fontWeight: 700, textAlign: 'center', marginBottom: '4px' }}>
                  Welcome Back
                </h2>
                
                <p style={{ color: '#9CA3AF', fontSize: '13px', textAlign: 'center', marginBottom: '24px' }}>
                  Login to your account
                </p>
                
                <div style={{ position: 'relative', marginBottom: '12px' }}>
                  <svg
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px' }}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#9CA3AF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0A1628',
                      color: 'white',
                      paddingLeft: '40px',
                      paddingRight: '12px',
                      paddingTop: '12px',
                      paddingBottom: '12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      fontSize: '16px',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.backgroundColor = '#0F2438'}
                    onBlur={(e) => e.target.style.backgroundColor = '#0A1628'}
                  />
                </div>
                
                <div style={{ position: 'relative', marginBottom: '12px' }}>
                  <svg
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px' }}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#9CA3AF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0A1628',
                      color: 'white',
                      paddingLeft: '40px',
                      paddingRight: '40px',
                      paddingTop: '12px',
                      paddingBottom: '12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      fontSize: '16px',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.backgroundColor = '#0F2438'}
                    onBlur={(e) => e.target.style.backgroundColor = '#0A1628'}
                  />
                  <button
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#9CA3AF',
                      cursor: 'pointer',
                      padding: '0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onMouseEnter={(e) => e.target.style.color = 'white'}
                    onMouseLeave={(e) => e.target.style.color = '#9CA3AF'}
                  >
                    {showPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    )}
                  </button>
                </div>

                <p style={{ color: '#9CA3AF', fontSize: '12px', textAlign: 'right', marginBottom: '24px', cursor: 'pointer' }}>
                  Forgot Password?
                </p>
                {authError && (
  <p style={{ color: '#EF4444', fontSize: '13px', textAlign: 'center', marginBottom: '12px' }}>
    {authError}
  </p>
)}
                <button
                  onClick={handleAuthSubmit}
                  className="w-full transition"
                  style={{
                    height: '48px',
                    backgroundColor: '#00C2FF',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginBottom: '12px'
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#00d9ff'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#00C2FF'}
                >
                  LOGIN
                </button>
                
                <p style={{ color: '#9CA3AF', fontSize: '12px', textAlign: 'center' }}>
                  Don&apos;t have an account?{' '}
                  <button
                    onClick={handleSwitchToRegister}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#00C2FF',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 600
                    }}
                    onMouseEnter={(e) => e.target.style.color = '#00d9ff'}
                    onMouseLeave={(e) => e.target.style.color = '#00C2FF'}
                  >
                    Register
                  </button>
                </p>
              </>
            ) : authStep === 3 ? (
              /* Step 3: Register Form */
              <>
                <button
                  onClick={handleBackToOptions}
                  className="mb-4 hover:text-white transition"
                  style={{ background: 'none', border: 'none', color: '#9CA3AF', cursor: 'pointer', fontSize: '20px' }}
                >
                  ←
                </button>
                
                <h2 style={{ color: 'white', fontSize: '22px', fontWeight: 700, textAlign: 'center', marginBottom: '4px' }}>
                  Create Account
                </h2>
                
                <p style={{ color: '#9CA3AF', fontSize: '13px', textAlign: 'center', marginBottom: '24px' }}>
                  Join Kenya&apos;s #1 Betting Site
                </p>
                
                <input
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#0A1628',
                    color: 'white',
                    paddingLeft: '12px',
                    paddingRight: '12px',
                    paddingTop: '12px',
                    paddingBottom: '12px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    fontSize: '16px',
                    boxSizing: 'border-box',
                    marginBottom: '12px',
                    outline: 'none'
                  }}
                  onFocus={(e) => e.target.style.backgroundColor = '#0F2438'}
                  onBlur={(e) => e.target.style.backgroundColor = '#0A1628'}
                />
                
                <div style={{ position: 'relative', marginBottom: '12px' }}>
                  <svg
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px' }}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#9CA3AF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                  <input
                    type="tel"
                    placeholder="Phone Number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0A1628',
                      color: 'white',
                      paddingLeft: '40px',
                      paddingRight: '12px',
                      paddingTop: '12px',
                      paddingBottom: '12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      fontSize: '16px',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.backgroundColor = '#0F2438'}
                    onBlur={(e) => e.target.style.backgroundColor = '#0A1628'}
                  />
                </div>
                
                <div style={{ position: 'relative', marginBottom: '24px' }}>
                  <svg
                    style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '16px', height: '16px' }}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#9CA3AF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#0A1628',
                      color: 'white',
                      paddingLeft: '40px',
                      paddingRight: '40px',
                      paddingTop: '12px',
                      paddingBottom: '12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      fontSize: '16px',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                    onFocus={(e) => e.target.style.backgroundColor = '#0F2438'}
                    onBlur={(e) => e.target.style.backgroundColor = '#0A1628'}
                  />
                  <button
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#9CA3AF',
                      cursor: 'pointer',
                      padding: '0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    onMouseEnter={(e) => e.target.style.color = 'white'}
                    onMouseLeave={(e) => e.target.style.color = '#9CA3AF'}
                  >
                    {showPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                        <line x1="1" y1="1" x2="23" y2="23"></line>
                      </svg>
                    )}
                  </button>
                </div>
                
                {authError && (
  <p style={{ color: '#EF4444', fontSize: '13px', textAlign: 'center', marginBottom: '12px' }}>
    {authError}
  </p>
)}
                <button
                  onClick={handleAuthSubmit}
                  className="w-full transition"
                  style={{
                    height: '48px',
                    backgroundColor: '#00C2FF',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '16px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    marginBottom: '12px'
                  }}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#00d9ff'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#00C2FF'}
                >
                  REGISTER
                </button>
                
                <p style={{ color: '#9CA3AF', fontSize: '12px', textAlign: 'center' }}>
                  Already have an account?{' '}
                  <button
                    onClick={handleSwitchToLogin}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#00C2FF',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 600
                    }}
                    onMouseEnter={(e) => e.target.style.color = '#00d9ff'}
                    onMouseLeave={(e) => e.target.style.color = '#00C2FF'}
                  >
                    Login
                  </button>
                </p>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Dark Backdrop for Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 bg-black/60 z-50 w-screen h-screen flex items-center justify-center" />
      )}

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center w-screen h-screen pointer-events-none" style={{ padding: '16px' }}>
          <div
            className="pointer-events-auto"
            style={{
              width: '100%',
              maxWidth: '380px',
              maxHeight: '90dvh',
              overflowY: 'auto',
              backgroundColor: '#0A1628',
              borderRadius: '12px',
              padding: '0',
              overflow: 'hidden'
            }}
          >
            <style>{`
              @keyframes spin {
                to { transform: rotate(360deg); }
              }
            `}</style>
            {depositStep === 1 ? (
              /* Deposit Form */
              <>
                {/* Header Section */}
                <div style={{
                  backgroundColor: '#0F1E33',
                  padding: '16px 20px',
                  borderRadius: '12px 12px 0 0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '0'
                }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <img 
                      src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/sp%20logo-ccJwIcAQRYnvlX6yIsKbfRohiAuqCs.png"
                      alt="SportPesa"
                      style={{ width: '32px', height: '32px' }}
                    />
                    <h2 style={{ color: 'white', fontSize: '18px', fontWeight: 700, margin: 0 }}>
                      Deposit
                    </h2>
                  </div>
                </div>

                {/* Bonus Banner with Gradient */}
                <div style={{
                  background: 'linear-gradient(135deg, #00C2FF, #0097CC)',
                  padding: '12px 20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0'
                }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white" xmlns="http://www.w3.org/2000/svg">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                    <div>
                      <p style={{ color: 'white', fontSize: '11px', fontWeight: 700, margin: '0 0 2px 0', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        Welcome Bonus
                      </p>
                      <p style={{ color: 'white', fontSize: '13px', margin: 0 }}>
                        Get KSH 300 on your KSH 100 deposit
                      </p>
                    </div>
                  </div>
                  <div style={{ color: 'white', fontSize: '28px', fontWeight: 700, textAlign: 'right' }}>
                    3X
                  </div>
                </div>

                {/* Amount Section */}
                <div style={{ padding: '16px' }}>
                  {/* M-Pesa Phone Number */}
                  <label style={{
                    display: 'block',
                    color: '#9CA3AF',
                    fontSize: '12px',
                    marginBottom: '10px'
                  }}>
                    M-Pesa Phone Number
                  </label>

                  <input
                    type="tel"
                    value={depositPhoneNumber}
                    onChange={(e) => setDepositPhoneNumber(e.target.value)}
                    placeholder="0712345678"
                    style={{
                      width: '100%',
                      height: '52px',
                      backgroundColor: '#0A1628',
                      color: 'white',
                      padding: '0 12px',
                      marginBottom: '16px',
                      border: '1px solid #1E3A5F',
                      borderRadius: '8px',
                      fontSize: '16px',
                      boxSizing: 'border-box',
                      outline: 'none'
                    }}
                  />

                  <label style={{
                    display: 'block',
                    color: '#9CA3AF',
                    fontSize: '12px',
                    marginBottom: '10px'
                  }}>
                    Enter Amount
                  </label>

                  {/* Amount Input */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    marginBottom: '12px',
                    height: '52px',
                    backgroundColor: '#0A1628',
                    border: '1px solid #1E3A5F',
                    borderRadius: '8px',
                    overflow: 'hidden'
                  }}>
                    <span style={{
                      paddingLeft: '12px',
                      color: '#9CA3AF',
                      fontSize: '14px',
                      fontWeight: 600
                    }}>
                      KSH
                    </span>

                    
                    <input
                      type="number"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      style={{
                        flex: '1 1 0',
                        minWidth: 0,
                        width: '100%',
                        backgroundColor: 'transparent',
                        color: 'white',
                        paddingRight: '12px',
                        paddingLeft: '12px',
                        border: 'none',
                        fontSize: '18px',
                        fontWeight: 700,
                        outline: 'none',
                        textAlign: 'right'
                      }}
                    />
                  </div>

                  {/* Quick Amount Pills */}
                  <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginBottom: '12px'
                  }}>
                    {['100', '200', '500', '1000'].map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setDepositAmount(amount)}
                        style={{
                          flex: '1 1 70px',
                          minWidth: '60px',
                          textAlign: 'center',
                          backgroundColor: 'transparent',
                          border: '1px solid #1E3A5F',
                          color: 'white',
                          fontSize: '13px',
                          fontWeight: 600,
                          padding: '8px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={(e) => {
                          e.target.style.borderColor = '#00C2FF';
                          e.target.style.color = '#00C2FF';
                        }}
                        onMouseLeave={(e) => {
                          e.target.style.borderColor = '#1E3A5F';
                          e.target.style.color = 'white';
                        }}
                      >
                        {amount}
                      </button>
                    ))}
                  </div>

                  <p style={{
                    color: '#9CA3AF',
                    fontSize: '11px',
                    margin: '0 0 20px 0',
                    paddingLeft: '8px',
                    whiteSpace: 'nowrap'
                  }}>
                    Min: KSH 100
                  </p>

                  {/* Deposit Button */}
                  <button
                    onClick={handleMPesaPayment}
                    style={{
                      width: '100%',
                      height: '52px',
                      backgroundColor: '#00C2FF',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      margin: '0 0 20px 0',
                      padding: '0 12px'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#00d9ff'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = '#00C2FF'}
                  >
                    DEPOSIT NOW
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </button>

                  {paymentError && (
                    <p style={{
                      color: '#EF4444',
                      fontSize: '13px',
                      textAlign: 'center',
                      marginBottom: '12px'
                    }}>
                      {paymentError}
                    </p>
                  )}
                </div>

                {/* Footer */}
                <div style={{
                  borderTop: '1px solid #1E3A5F',
                  padding: '12px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                  <p style={{
                    color: '#9CA3AF',
                    fontSize: '11px',
                    margin: 0
                  }}>
                    Secured by SportPesa. Funds reflect instantly.
                  </p>
                </div>
              </>
) : depositStep === 2 ? (
              /* Loading/Processing */
              <>
                <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    border: '4px solid rgba(0, 194, 255, 0.3)',
                    borderTopColor: '#00C2FF',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    margin: '0 auto 16px'
                  }} />
                  <p style={{ color: 'white', fontSize: '16px', fontWeight: 600, textAlign: 'center', marginBottom: '8px' }}>
                    STK push sent to {depositPhoneNumber}
                  </p>
                  <p style={{ color: '#9CA3AF', fontSize: '13px', textAlign: 'center', marginBottom: '24px' }}>
                    Check your phone and enter your M-Pesa PIN
                  </p>
                  {paymentError && (
                    <p style={{ color: '#EF4444', fontSize: '13px', textAlign: 'center', marginBottom: '16px' }}>
                      {paymentError}
                    </p>
                  )}
                  <button
                    onClick={handleMPesaPayment}
                    style={{
                      width: '100%',
                      height: '48px',
                      backgroundColor: '#00C2FF',
                      color: 'white',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      marginBottom: '12px'
                    }}
                  >
                    RESEND STK PUSH
                  </button>
                  <button
                    onClick={() => {
                      if (pollInterval) clearInterval(pollInterval)
                      setPollInterval(null)
                      setDepositStep(1)
                      setPaymentError('')
                    }}
                    style={{
                      width: '100%',
                      height: '48px',
                      backgroundColor: 'transparent',
                      color: '#9CA3AF',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px',
                      fontSize: '15px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    CANCEL
                  </button>
                </div>
              </>
            ) : (
              /* Success */
              <>
                <div style={{ textAlign: 'center', padding: '24px 20px' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    backgroundColor: 'rgba(34, 197, 94, 0.2)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px'
                  }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                  </div>
                  <p style={{
                    color: 'white',
                    fontSize: '16px',
                    fontWeight: 700,
                    textAlign: 'center',
                    marginBottom: '24px'
                  }}>
                    KSH {depositAmount} deposited. KSH 300 bonus credited.
                  </p>
                  <button
                    onClick={handleDepositConfirm}
                    style={{
                      width: '100%',
                      height: '48px',
                      backgroundColor: '#00C2FF',
                      color: '#0A1628',
                      border: 'none',
                      borderRadius: '8px',
                      fontSize: '16px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                    onMouseEnter={(e) => e.target.style.backgroundColor = '#00d9ff'}
                    onMouseLeave={(e) => e.target.style.backgroundColor = '#00C2FF'}
                  >
                    CONFIRM
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}