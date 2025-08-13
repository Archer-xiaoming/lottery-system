import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase, LotteryRecord } from '../lib/supabase'
import { Trophy, Gift, Home, Share2, Sparkles, Download } from 'lucide-react'
import html2canvas from 'html2canvas'

export default function LotteryResult() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [result, setResult] = useState<LotteryRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (id) {
      fetchResult(id)
    }
  }, [id])

  const fetchResult = async (recordId: string) => {
    try {
      const { data, error } = await supabase
        .from('lottery_records')
        .select('*, prize:prizes(*)')
        .eq('id', recordId)
        .single()

      if (error) throw error
      setResult(data)
      
      if (data.is_winner) {
        setShowConfetti(true)
      }
    } catch (err: any) {
      setError('获取抽奖结果失败')
    } finally {
      setLoading(false)
    }
  }

  const handleShare = async () => {
    if (!result) return

    try {
      // 生成海报
      const posterElement = document.getElementById('lottery-poster')
      if (!posterElement) {
        alert('海报生成失败，请重试')
        return
      }

      // 使用html2canvas生成图片
      const canvas = await html2canvas(posterElement, {
        backgroundColor: '#1e293b',
        scale: 2,
        useCORS: true,
        allowTaint: true,
        width: posterElement.offsetWidth,
        height: posterElement.offsetHeight
      })

      // 转换为blob
      canvas.toBlob(async (blob) => {
        if (!blob) {
          alert('海报生成失败，请重试')
          return
        }

        const shareText = result.is_winner 
          ? `🎉 我在幸运抽奖中获得了「${result.prize?.name}」！快来参加抽奖吧！`
          : `参加了幸运抽奖活动，虽然这次没中奖，但下次一定会更幸运！🍀`

        // 尝试使用Web Share API分享图片
        if (navigator.share && navigator.canShare) {
          const file = new File([blob], 'lottery-result.png', { type: 'image/png' })
          const shareData = {
            title: '幸运抽奖结果',
            text: shareText,
            files: [file]
          }

          if (navigator.canShare(shareData)) {
            try {
              await navigator.share(shareData)
              return
            } catch (err) {
              // 分享被取消或失败，继续执行下载逻辑
            }
          }
        }

        // 降级方案：下载图片
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `抽奖结果-${result.participant_name}-${new Date().toLocaleDateString()}.png`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        
        alert('海报已保存到下载文件夹！')
      }, 'image/png', 0.9)

    } catch (err) {
      console.error('生成海报失败:', err)
      alert('海报生成失败，请重试')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">加载结果中...</p>
        </div>
      </div>
    )
  }

  if (error || !result) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-white text-lg mb-4">{error || '未找到抽奖结果'}</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            返回首页
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Celebration Effects */}
      <AnimatePresence>
        {showConfetti && (
          <div className="absolute inset-0 pointer-events-none z-50">
            {/* Emoji fireworks falling from sky */}
            {[...Array(30)].map((_, i) => {
              const emojis = ['🎆', '🎇', '✨', '🎉', '🎊', '⭐', '💫', '🌟']
              const emoji = emojis[Math.floor(Math.random() * emojis.length)]
              return (
                <motion.div
                  key={`emoji-${i}`}
                  className="absolute text-2xl select-none"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: '-50px'
                  }}
                  initial={{ y: -50, rotate: 0, scale: 0 }}
                  animate={{
                    y: window.innerHeight + 50,
                    rotate: Math.random() * 720 - 360,
                    scale: [0, 1, 0.8, 1],
                    x: Math.random() * 300 - 150
                  }}
                  transition={{
                    duration: 4 + Math.random() * 2,
                    delay: Math.random() * 3,
                    ease: 'easeOut',
                    repeat: Infinity,
                    repeatDelay: Math.random() * 2
                  }}
                >
                  {emoji}
                </motion.div>
              )
            })}
            
            {/* Sparkle burst effect */}
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={`sparkle-${i}`}
                className="absolute text-yellow-300 text-lg select-none"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 30}%`
                }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{
                  scale: [0, 1.5, 0],
                  opacity: [0, 1, 0],
                  rotate: [0, 180]
                }}
                transition={{
                  duration: 2,
                  delay: Math.random() * 1.5,
                  repeat: Infinity,
                  repeatType: 'loop'
                }}
              >
                ✨
              </motion.div>
            ))}
            
            {/* Celebration text floating up */}
            {['🎉恭喜🎉', '🎊中奖啦🎊', '✨太棒了✨'].map((text, i) => (
              <motion.div
                key={`text-${i}`}
                className="absolute text-white font-bold text-lg select-none drop-shadow-lg"
                style={{
                  left: `${20 + i * 30}%`,
                  top: '80%'
                }}
                initial={{ y: 0, opacity: 0, scale: 0 }}
                animate={{
                  y: -200,
                  opacity: [0, 1, 1, 0],
                  scale: [0, 1.2, 1, 0.8]
                }}
                transition={{
                  duration: 3,
                  delay: 0.5 + i * 0.3,
                  ease: 'easeOut',
                  repeat: Infinity,
                  repeatDelay: 1 + Math.random() * 2
                }}
              >
                {text}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-10 left-10 w-32 h-32 bg-yellow-300 rounded-full opacity-20 animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-24 h-24 bg-red-300 rounded-full opacity-20 animate-bounce"></div>
        <div className="absolute top-1/2 right-1/4 w-16 h-16 bg-pink-300 rounded-full opacity-20 animate-pulse"></div>
      </div>

      {/* Main content */}
      <motion.div
        id="lottery-poster"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative z-10 w-full max-w-md text-center"
      >
        {result.is_winner ? (
          // Winner result
          <>
            <motion.div
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mb-6 sm:mb-8"
            >
              <div className="text-5xl sm:text-6xl mb-4">🎉</div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 drop-shadow-lg">
                恭喜中奖！
              </h1>
              <p className="text-white/80 text-base sm:text-lg">您获得了精美奖品</p>
            </motion.div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-b from-yellow-400 to-yellow-600 p-6 sm:p-8 rounded-3xl shadow-2xl border-4 border-yellow-300 mb-6 sm:mb-8 relative overflow-hidden"
            >
              {/* Sparkle effects */}
              <div className="absolute inset-0 pointer-events-none">
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute text-yellow-200"
                    style={{
                      left: `${10 + i * 12}%`,
                      top: `${20 + (i % 3) * 30}%`
                    }}
                    animate={{
                      scale: [0.5, 1, 0.5],
                      rotate: [0, 180, 360],
                      opacity: [0.3, 1, 0.3]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      delay: i * 0.3
                    }}
                  >
                    <Sparkles className="w-4 h-4" />
                  </motion.div>
                ))}
              </div>

              <div className="relative z-10">
                <Trophy className="w-12 h-12 sm:w-16 sm:h-16 text-white mx-auto mb-4" />
                <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
                  {result.prize?.name}
                </h2>
                {result.prize?.description && (
                  <p className="text-sm sm:text-base text-white/90">{result.prize.description}</p>
                )}
              </div>
            </motion.div>
          </>
        ) : (
          // No prize result
          <>
            <motion.div
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mb-6 sm:mb-8"
            >
              <div className="text-5xl sm:text-6xl mb-4">🍀</div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 drop-shadow-lg">
                感谢参与！
              </h1>
              <p className="text-white/80 text-base sm:text-lg">这次没有中奖，下次再来试试运气吧</p>
            </motion.div>

            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="bg-gradient-to-b from-gray-400 to-gray-600 p-6 sm:p-8 rounded-3xl shadow-2xl border-4 border-gray-300 mb-6 sm:mb-8"
            >
              <Gift className="w-12 h-12 sm:w-16 sm:h-16 text-white mx-auto mb-4" />
              <h2 className="text-lg sm:text-xl font-bold text-white mb-2">
                未中奖
              </h2>
              <p className="text-sm sm:text-base text-white/90">继续努力，好运就在下一次！</p>
            </motion.div>
          </>
        )}

        {/* Participant info */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="bg-white/10 backdrop-blur-sm rounded-xl p-4 mb-6 border border-white/20"
        >
          <p className="text-white/80 text-sm mb-1">参与者</p>
          <p className="text-white font-semibold text-lg">{result.participant_name}</p>
          <p className="text-white/60 text-xs mt-2">
            抽奖时间: {new Date(result.drawn_at).toLocaleString('zh-CN')}
          </p>
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="space-y-3"
        >
          <button
            onClick={handleShare}
            className="w-full py-3 sm:py-4 bg-white/10 backdrop-blur-sm border border-white/20 text-white font-semibold rounded-xl hover:bg-white/20 transform hover:scale-105 transition-all duration-200 flex items-center justify-center space-x-2 min-h-[48px] sm:min-h-[56px]"
          >
            <Download className="w-5 h-5" />
            <span className="text-base sm:text-lg">生成海报</span>
          </button>
          
          <button
            onClick={() => navigate('/')}
            className="w-full py-3 sm:py-4 bg-white/10 backdrop-blur-sm border border-white/20 text-white font-semibold rounded-xl hover:bg-white/20 transform hover:scale-105 transition-all duration-200 flex items-center justify-center space-x-2 min-h-[48px] sm:min-h-[56px]"
          >
            <Home className="w-5 h-5" />
            <span className="text-base sm:text-lg">返回首页</span>
          </button>
        </motion.div>
      </motion.div>
    </div>
  )
}