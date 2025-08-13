import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { supabase } from '../lib/supabase'
import { Settings, Trophy, Sparkles, AlertCircle, Gift, ChevronLeft, ChevronRight } from 'lucide-react'

export default function Home() {
  const navigate = useNavigate()
  const { currentCode, participantName, isDrawing, setCode, setParticipantName, setDrawing, setLastResult } = useStore()
  const [reels, setReels] = useState(['7', '7', '7'])
  const [showResult, setShowResult] = useState(false)
  const [error, setError] = useState('')
  const [hasActiveSession, setHasActiveSession] = useState(false)
  const [activeSession, setActiveSession] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [prizes, setPrizes] = useState<any[]>([])
  const [currentPrizeIndex, setCurrentPrizeIndex] = useState(0)

  const symbols = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣', '🎰']

  // 获取奖品数据
  const fetchPrizes = async () => {
    try {
      const { data, error } = await supabase
        .from('prizes')
        .select('*')
        .gt('remaining_quantity', 0)
        .order('probability', { ascending: false })

      if (error) throw error
      setPrizes(data || [])
    } catch (error) {
      console.error('获取奖品数据失败:', error)
      setPrizes([])
    }
  }

  // 检查是否有活跃场次
  const checkActiveSession = async () => {
    try {
      const { data, error } = await supabase
        .from('lottery_sessions')
        .select('*')
        .eq('status', 'active')
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      if (data) {
        setHasActiveSession(true)
        setActiveSession(data)
        // 获取奖品数据
        await fetchPrizes()
      } else {
        setHasActiveSession(false)
        setActiveSession(null)
        setPrizes([])
      }
    } catch (error) {
      console.error('Failed to check active session:', error)
      setHasActiveSession(false)
      setActiveSession(null)
      setPrizes([])
    } finally {
      setLoading(false)
    }
  }

  // 轮播控制
  const nextSlide = () => {
    if (prizes.length > 3) {
      setCurrentPrizeIndex((prev) => (prev + 3) % prizes.length)
    }
  }

  const prevSlide = () => {
    if (prizes.length > 3) {
      setCurrentPrizeIndex((prev) => (prev - 3 + prizes.length) % prizes.length)
    }
  }

  // 自动轮播
  useEffect(() => {
    if (prizes.length > 3) {
      const interval = setInterval(nextSlide, 4000)
      return () => clearInterval(interval)
    }
  }, [prizes.length])

  useEffect(() => {
    checkActiveSession()
  }, [])

  const spinReels = () => {
    const duration = 2000
    const interval = 100
    let elapsed = 0

    const spin = setInterval(() => {
      setReels([
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)],
        symbols[Math.floor(Math.random() * symbols.length)]
      ])
      elapsed += interval

      if (elapsed >= duration) {
        clearInterval(spin)
        // Final result
        setReels(['🎁', '🏆', '✨'])
        setTimeout(() => setShowResult(true), 500)
      }
    }, interval)
  }

  const handleDraw = async () => {
    if (!hasActiveSession) {
      setError('当前没有进行中的抽奖活动')
      return
    }
    
    if (!currentCode.trim()) {
      setError('请输入抽奖口令码')
      return
    }
    if (!participantName.trim()) {
      setError('请输入您的姓名')
      return
    }

    setError('')
    setDrawing(true)
    setShowResult(false)
    
    // Start reel animation
    spinReels()

    try {
      // Check if code exists in active session and is not used
      const { data: codeData, error: codeError } = await supabase
        .from('lottery_codes')
        .select('*')
        .eq('code', currentCode)
        .eq('session_id', activeSession.id)
        .eq('is_used', false)
        .single()

      if (codeError || !codeData) {
        throw new Error('抽奖口令码无效或已使用')
      }

      // Get available prizes
      const { data: prizes, error: prizesError } = await supabase
        .from('prizes')
        .select('*')
        .gt('remaining_quantity', 0)

      if (prizesError) throw prizesError

      // Lottery logic based on session settings
      let selectedPrize = null
      const random = Math.random()
      let cumulativeProbability = 0

      if (activeSession.probability_mode === 'random') {
        // Random mode: equal probability for all available prizes
        if (prizes && prizes.length > 0) {
          const totalQuantity = prizes.reduce((sum, p) => sum + p.remaining_quantity, 0)
          if (totalQuantity > 0) {
            let randomIndex = Math.floor(Math.random() * totalQuantity)
            for (const prize of prizes) {
              if (randomIndex < prize.remaining_quantity) {
                selectedPrize = prize
                break
              }
              randomIndex -= prize.remaining_quantity
            }
          }
        }
      } else {
        // Custom mode: use session-specific probabilities
        const sessionProbabilities = activeSession.probability_settings || {}
        const availablePrizes = (prizes || []).filter(p => p.remaining_quantity > 0)
        
        if (availablePrizes.length > 0) {
          // Calculate total probability for available prizes
          let totalProbability = 0
          for (const prize of availablePrizes) {
            totalProbability += sessionProbabilities[prize.id] || 0
          }
          
          // If total probability is 0 or very low, ensure guaranteed win by distributing equal probability
          if (totalProbability < 0.01) {
            const equalProbability = 1.0 / availablePrizes.length
            for (const prize of availablePrizes) {
              cumulativeProbability += equalProbability
              if (random <= cumulativeProbability) {
                selectedPrize = prize
                break
              }
            }
          } else {
            // Use configured probabilities but normalize to ensure someone wins
            const normalizedRandom = random * totalProbability
            let currentProbability = 0
            
            for (const prize of availablePrizes) {
              const probability = sessionProbabilities[prize.id] || 0
              currentProbability += probability
              if (normalizedRandom <= currentProbability) {
                selectedPrize = prize
                break
              }
            }
            
            // Fallback: if no prize selected due to rounding errors, select the last available prize
            if (!selectedPrize && availablePrizes.length > 0) {
              selectedPrize = availablePrizes[availablePrizes.length - 1]
            }
          }
        }
      }

      const isWinner = selectedPrize !== null

      // Create lottery record
      const { data: record, error: recordError } = await supabase
        .from('lottery_records')
        .insert({
          lottery_code: codeData.code,
          prize_id: selectedPrize?.id || null,
          prize_name: selectedPrize?.name || null,
          participant_name: participantName,
          is_winner: isWinner
        })
        .select('*, prize:prizes(*)')
        .single()

      if (recordError) throw recordError

      // Mark code as used
      await supabase
        .from('lottery_codes')
        .update({ is_used: true, used_at: new Date().toISOString() })
        .eq('id', codeData.id)

      // Update prize quantity if won
      if (selectedPrize) {
        await supabase
          .from('prizes')
          .update({ remaining_quantity: selectedPrize.remaining_quantity - 1 })
          .eq('id', selectedPrize.id)
      }

      setLastResult(record)
      
      // Wait for animation to complete
      setTimeout(() => {
        setDrawing(false)
        navigate(`/result/${record.id}`)
      }, 3000)

    } catch (err: any) {
      setError(err.message || '抽奖失败，请重试')
      setDrawing(false)
      setShowResult(false)
      setReels(['7', '7', '7'])
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-4 -left-4 w-16 h-16 sm:w-24 sm:h-24 bg-yellow-300 rounded-full opacity-20 animate-pulse"></div>
        <div className="absolute top-20 right-4 sm:right-8 w-12 h-12 sm:w-16 sm:h-16 bg-red-300 rounded-full opacity-20 animate-bounce"></div>
        <div className="absolute bottom-20 left-4 sm:left-8 w-16 h-16 sm:w-20 sm:h-20 bg-pink-300 rounded-full opacity-20 animate-pulse"></div>
        <div className="absolute bottom-8 right-16 sm:right-20 w-10 h-10 sm:w-12 sm:h-12 bg-yellow-300 rounded-full opacity-20 animate-bounce"></div>
      </div>

      {/* Admin button */}
      <button
        onClick={() => navigate('/admin/login')}
        className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
      >
        <Settings className="w-6 h-6" />
      </button>

      {/* Main content */}
      <div className="relative z-10 w-full max-w-md">
        {/* Title */}
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-6 sm:mb-8"
        >
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 drop-shadow-lg">
            🎰 幸运抽奖 🎰
          </h1>
          {loading ? (
            <p className="text-white/80 text-base sm:text-lg">加载中...</p>
          ) : hasActiveSession ? (
            <div>
              <p className="text-white/80 text-base sm:text-lg">输入口令码，开启幸运之旅！</p>
              <p className="text-green-300 text-sm mt-1">当前场次：{activeSession?.name}</p>
            </div>
          ) : (
            <div>
              <p className="text-gray-400 text-base sm:text-lg">当前暂无抽奖活动</p>
              <div className="flex items-center justify-center mt-2 text-red-300">
                <AlertCircle className="w-4 h-4 mr-1" />
                <p className="text-sm">请等待管理员开启新的抽奖场次</p>
              </div>
            </div>
          )}
        </motion.div>

        {/* Prize Preview */}
        {hasActiveSession && prizes.length > 0 && (
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mb-4 sm:mb-6"
          >
            <div className="bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 p-3 sm:p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Gift className="w-4 h-4 text-yellow-300" />
                  <h3 className="text-white font-semibold text-base">奖品预览</h3>
                </div>
                {prizes.length > 3 && (
                  <div className="flex space-x-2">
                    <button
                      onClick={prevSlide}
                      className="p-1 bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={nextSlide}
                      className="p-1 bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                {prizes.slice(currentPrizeIndex, currentPrizeIndex + 3).map((prize, index) => (
                  <motion.div
                    key={`${prize.id}-${currentPrizeIndex}`}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white/5 rounded-lg p-2 border border-white/10 text-center"
                  >
                    <div className="w-12 h-12 mx-auto mb-2 rounded-lg overflow-hidden bg-white/10 flex items-center justify-center">
                      {prize.image_url ? (
                        <img
                          src={prize.image_url}
                          alt={prize.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.style.display = 'none'
                            target.nextElementSibling?.classList.remove('hidden')
                          }}
                        />
                      ) : null}
                      <Gift className={`w-6 h-6 text-white/60 ${prize.image_url ? 'hidden' : ''}`} />
                    </div>
                    <h4 className="text-white font-medium text-xs mb-1 truncate">
                      {prize.name}
                    </h4>
                    <div className="flex items-center justify-center">
                      <span className="text-yellow-300 text-xs font-medium">
                        剩余 {prize.remaining_quantity}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Slot machine */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className={`p-6 rounded-3xl shadow-2xl border-4 mb-6 transition-all duration-300 ${
            hasActiveSession && !loading
              ? 'bg-gradient-to-b from-yellow-400 to-yellow-600 border-yellow-300'
              : 'bg-gradient-to-b from-gray-400 to-gray-600 border-gray-300 opacity-60'
          }`}
        >
          <div className="bg-red-600 p-4 rounded-2xl shadow-inner">
            <div className="flex justify-center space-x-2 mb-4">
              {reels.map((symbol, index) => (
                <motion.div
                  key={index}
                  className="w-20 h-20 bg-white rounded-xl flex items-center justify-center text-3xl font-bold shadow-lg"
                  animate={isDrawing ? { y: [-10, 10, -10] } : {}}
                  transition={{
                    duration: 0.3,
                    repeat: isDrawing ? Infinity : 0,
                    delay: index * 0.1
                  }}
                >
                  {symbol}
                </motion.div>
              ))}
            </div>
            
            {/* Sparkle effects */}
            <AnimatePresence>
              {isDrawing && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 pointer-events-none"
                >
                  {[...Array(6)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute text-yellow-300"
                      style={{
                        left: `${20 + i * 15}%`,
                        top: `${30 + (i % 2) * 40}%`
                      }}
                      animate={{
                        scale: [0, 1, 0],
                        rotate: [0, 180, 360]
                      }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        delay: i * 0.2
                      }}
                    >
                      <Sparkles className="w-6 h-6" />
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Input form */}
        <motion.div
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="space-y-3 sm:space-y-4"
        >
          <div>
            <input
              type="text"
              placeholder={hasActiveSession ? "请输入抽奖口令码" : "当前无抽奖活动"}
              value={currentCode}
              onChange={(e) => setCode(e.target.value)}
              disabled={isDrawing || !hasActiveSession || loading}
              className={`w-full p-3 sm:p-4 text-base sm:text-lg text-center rounded-xl border focus:outline-none backdrop-blur-sm transition-all duration-300 ${
                hasActiveSession && !loading
                  ? 'border-white/20 focus:border-white/40 bg-white/10 text-white placeholder-white/60'
                  : 'border-white/10 bg-white/5 text-white/50 placeholder-white/30 cursor-not-allowed'
              }`}
            />
          </div>
          
          <div>
            <input
              type="text"
              placeholder={hasActiveSession ? "请输入您的姓名" : "当前无抽奖活动"}
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              disabled={isDrawing || !hasActiveSession || loading}
              className={`w-full p-3 sm:p-4 text-base sm:text-lg text-center rounded-xl border focus:outline-none backdrop-blur-sm transition-all duration-300 ${
                hasActiveSession && !loading
                  ? 'border-white/20 focus:border-white/40 bg-white/10 text-white placeholder-white/60'
                  : 'border-white/10 bg-white/5 text-white/50 placeholder-white/30 cursor-not-allowed'
              }`}
            />
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-red-100 text-center bg-red-500/20 backdrop-blur-sm p-3 rounded-lg"
            >
              {error}
            </motion.div>
          )}

          <motion.button
            onClick={handleDraw}
            disabled={isDrawing || !hasActiveSession || loading}
            className={`w-full py-3 sm:py-4 text-lg sm:text-xl font-bold text-white rounded-xl shadow-lg transform transition-all duration-200 min-h-[48px] sm:min-h-[56px] ${
              hasActiveSession && !loading
                ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 hover:scale-105 cursor-pointer'
                : 'bg-gradient-to-r from-gray-400 to-gray-500 cursor-not-allowed opacity-60'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
            whileTap={hasActiveSession && !loading ? { scale: 0.95 } : {}}
          >
            {isDrawing ? (
              <div className="flex items-center justify-center space-x-2">
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>抽奖中...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center space-x-2">
                {hasActiveSession && !loading ? (
                  <>
                    <Trophy className="w-6 h-6" />
                    <span>开始抽奖</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-6 h-6" />
                    <span>{loading ? '加载中...' : '暂无抽奖活动'}</span>
                  </>
                )}
              </div>
            )}
          </motion.button>
        </motion.div>
      </div>
    </div>
  )
}