import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore'
import { supabase } from '../lib/supabase'
import { 
  Users, 
  Gift, 
  Code, 
  BarChart3, 
  LogOut, 
  Home,
  Trophy,
  Target,
  Calendar,
  Download,
  Clock,
  Trash2,
  X
} from 'lucide-react'

interface Stats {
  totalParticipants: number
  totalPrizes: number
  totalCodes: number
  totalDraws: number
  winners: number
  usedCodes: number
}

interface WinningRecord {
  id: number
  participant_name: string
  prize_name: string
  drawn_at: string
  is_verified: boolean
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const logout = useStore((state) => state.logout)
  const [stats, setStats] = useState({
    totalParticipants: 0,
    totalPrizes: 0,
    totalCodes: 0,
    totalDraws: 0,
    winners: 0,
    usedCodes: 0
  })
  const [winningRecords, setWinningRecords] = useState<WinningRecord[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalRecords, setTotalRecords] = useState(0)
  const recordsPerPage = 5
  const [loading, setLoading] = useState(true)
  const [deletingRecord, setDeletingRecord] = useState<WinningRecord | null>(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetchStats()
    fetchWinningRecords(currentPage)
  }, [currentPage])

  const fetchStats = async () => {
    try {
      // Fetch all statistics
      const [participantsRes, prizesRes, codesRes, recordsRes] = await Promise.all([
        supabase.from('participants').select('id', { count: 'exact' }),
        supabase.from('prizes').select('id', { count: 'exact' }),
        supabase.from('lottery_codes').select('id, is_used', { count: 'exact' }),
        supabase.from('lottery_records').select('id, is_winner', { count: 'exact' })
      ])

      const usedCodesCount = codesRes.data?.filter(code => code.is_used).length || 0
      const winnersCount = recordsRes.data?.filter(record => record.is_winner).length || 0

      setStats({
        totalParticipants: participantsRes.count || 0,
        totalPrizes: prizesRes.count || 0,
        totalCodes: codesRes.count || 0,
        totalDraws: recordsRes.count || 0,
        winners: winnersCount,
        usedCodes: usedCodesCount
      })
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchWinningRecords = async (page = 1) => {
    try {
      // 获取总记录数
      const { count, error: countError } = await supabase
        .from('lottery_records')
        .select('*', { count: 'exact', head: true })
        .eq('is_winner', true)

      if (countError) throw countError
      setTotalRecords(count || 0)

      // 获取当前页的记录
      const from = (page - 1) * recordsPerPage
      const to = from + recordsPerPage - 1

      const { data, error } = await supabase
        .from('lottery_records')
        .select(`
          id,
          participant_name,
          prize_name,
          drawn_at,
          is_verified
        `)
        .eq('is_winner', true)
        .order('drawn_at', { ascending: false })
        .range(from, to)

      if (error) throw error
      setWinningRecords(data || [])
    } catch (error) {
      console.error('获取中奖记录失败:', error)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/admin/login')
  }

  const exportToExcel = () => {
    // 创建CSV格式的数据
    const headers = ['参与者姓名', '奖品名称', '中奖时间']
    const csvContent = [
      headers.join(','),
      ...winningRecords.map(record => [
        record.participant_name,
        record.prize_name,
        new Date(record.drawn_at).toLocaleString('zh-CN')
      ].join(','))
    ].join('\n')

    // 创建下载链接
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `中奖记录_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleDeleteRecord = (record: WinningRecord) => {
    setDeletingRecord(record)
    setShowDeleteModal(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return

    setDeleting(true)
    try {
      const { error } = await supabase
        .from('lottery_records')
        .delete()
        .eq('id', deletingRecord.id)

      if (error) {
        console.error('删除中奖记录失败:', error)
        alert('删除失败，请重试')
        return
      }

      // 重新获取数据
      await fetchStats()
      await fetchWinningRecords(currentPage)
      setShowDeleteModal(false)
      setDeletingRecord(null)
      
      alert('删除成功')
    } catch (error) {
      console.error('删除中奖记录时发生错误:', error)
      alert('删除失败，请重试')
    } finally {
      setDeleting(false)
    }
  }

  const handleCancelDelete = () => {
    setShowDeleteModal(false)
    setDeletingRecord(null)
  }

  const handleVerificationChange = async (recordId: number, isVerified: boolean) => {
    try {
      const { error } = await supabase
        .from('lottery_records')
        .update({ is_verified: isVerified })
        .eq('id', recordId)

      if (error) {
        console.error('更新核销状态失败:', error)
        alert('更新失败，请重试')
        return
      }

      // 更新本地状态
      setWinningRecords(prev => 
        prev.map(record => 
          record.id === recordId 
            ? { ...record, is_verified: isVerified }
            : record
        )
      )
    } catch (error) {
      console.error('更新核销状态时发生错误:', error)
      alert('更新失败，请重试')
    }
  }

  const menuItems = [
    {
      title: '场次管理',
      description: '管理抽奖场次和口令码',
      icon: Calendar,
      path: '/admin/sessions',
      color: 'from-indigo-500 to-indigo-600'
    },
    {
      title: '奖品管理',
      description: '设置奖品和中奖概率',
      icon: Gift,
      path: '/admin/prizes',
      color: 'from-green-500 to-green-600'
    }
  ]

  const statCards = [
    {
      title: '总参与人数',
      value: stats.totalParticipants,
      icon: Users,
      color: 'from-blue-400 to-blue-500'
    },
    {
      title: '奖品种类',
      value: stats.totalPrizes,
      icon: Gift,
      color: 'from-green-400 to-green-500'
    },
    {
      title: '生成口令',
      value: stats.totalCodes,
      icon: Code,
      color: 'from-purple-400 to-purple-500'
    },
    {
      title: '抽奖次数',
      value: stats.totalDraws,
      icon: Target,
      color: 'from-orange-400 to-orange-500'
    },
    {
      title: '中奖人数',
      value: stats.winners,
      icon: Trophy,
      color: 'from-yellow-400 to-yellow-500'
    },
    {
      title: '已用口令',
      value: stats.usedCodes,
      icon: Calendar,
      color: 'from-red-400 to-red-500'
    }
  ]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-between items-center mb-6 sm:mb-8"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">管理后台</h1>
            <p className="text-white/70 text-sm sm:text-base">抽奖系统管理控制台</p>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={() => navigate('/')}
              className="p-3 bg-white/10 backdrop-blur-sm rounded-xl text-white hover:bg-white/20 transition-colors"
              title="返回首页"
            >
              <Home className="w-6 h-6" />
            </button>
            <button
              onClick={handleLogout}
              className="p-3 bg-red-500/20 backdrop-blur-sm rounded-xl text-white hover:bg-red-500/30 transition-colors"
              title="退出登录"
            >
              <LogOut className="w-6 h-6" />
            </button>
          </div>
        </motion.div>

        {/* Menu Cards - 管理模块放在最上方 */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8"
        >
          {menuItems.map((item, index) => {
            const IconComponent = item.icon
            return (
              <motion.div
                key={item.title}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.1 + index * 0.1 }}
                onClick={() => navigate(item.path)}
                className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-white/20 cursor-pointer hover:bg-white/20 transition-all duration-200 transform hover:scale-105"
              >
                <div className={`w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r ${item.color} rounded-2xl flex items-center justify-center mb-3 sm:mb-4`}>
                  <IconComponent className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <h3 className="text-white text-lg sm:text-xl font-bold mb-2">{item.title}</h3>
                <p className="text-white/70 text-sm sm:text-base">{item.description}</p>
              </motion.div>
            )
          })}
        </motion.div>

        {/* Winning Records */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-white/20 mb-6 sm:mb-8"
        >
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div className="flex items-center">
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-white mr-2" />
              <h3 className="text-white text-lg sm:text-xl font-bold">中奖记录</h3>
            </div>
            <button
              onClick={exportToExcel}
              className="flex items-center px-3 py-2 bg-green-500/20 hover:bg-green-500/30 rounded-lg text-white text-sm transition-colors"
            >
              <Download className="w-4 h-4 mr-1" />
              导出表格
            </button>
          </div>
          
          {winningRecords.length > 0 ? (
            <>
              <div className="space-y-3">
                {winningRecords.map((record, index) => (
                  <motion.div
                    key={record.id}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.2 + index * 0.05 }}
                    className="bg-white/5 rounded-lg p-3 sm:p-4 border border-white/10"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 sm:space-x-4">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full flex items-center justify-center">
                          <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                        </div>
                        <div>
                          <p className="text-white font-semibold text-sm sm:text-base">{record.participant_name}</p>
                          <p className="text-white/70 text-xs sm:text-sm">{record.prize_name}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center text-white/60 text-xs sm:text-sm">
                          <Clock className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                          {new Date(record.drawn_at).toLocaleString('zh-CN', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </div>
                        <div className="flex items-center space-x-2">
                          <label className="flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={record.is_verified || false}
                              onChange={(e) => handleVerificationChange(record.id, e.target.checked)}
                              className="sr-only"
                            />
                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                              record.is_verified 
                                ? 'bg-green-500 border-green-500' 
                                : 'border-white/40 hover:border-white/60'
                            }`}>
                              {record.is_verified && (
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              )}
                            </div>
                          </label>
                          <span className="text-white/60 text-xs">
                            {record.is_verified ? '已核销' : '未核销'}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteRecord(record)}
                          className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                          title="删除记录"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
              
              {/* 分页控件 */}
              {totalRecords > recordsPerPage && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/10">
                  <div className="text-white/60 text-sm">
                    共 {totalRecords} 条记录，第 {currentPage} 页，共 {Math.ceil(totalRecords / recordsPerPage)} 页
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-2 bg-white/10 hover:bg-white/20 disabled:bg-white/5 disabled:text-white/30 rounded-lg text-white text-sm transition-colors disabled:cursor-not-allowed"
                    >
                      上一页
                    </button>
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.ceil(totalRecords / recordsPerPage) }, (_, i) => i + 1)
                        .filter(page => {
                          const totalPages = Math.ceil(totalRecords / recordsPerPage)
                          if (totalPages <= 5) return true
                          if (page === 1 || page === totalPages) return true
                          if (Math.abs(page - currentPage) <= 1) return true
                          return false
                        })
                        .map((page, index, array) => {
                          const prevPage = array[index - 1]
                          const showEllipsis = prevPage && page - prevPage > 1
                          return (
                            <div key={page} className="flex items-center">
                              {showEllipsis && (
                                <span className="px-2 text-white/40 text-sm">...</span>
                              )}
                              <button
                                onClick={() => setCurrentPage(page)}
                                className={`w-8 h-8 rounded-lg text-sm transition-colors ${
                                  currentPage === page
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-white/10 hover:bg-white/20 text-white'
                                }`}
                              >
                                {page}
                              </button>
                            </div>
                          )
                        })}
                    </div>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(Math.ceil(totalRecords / recordsPerPage), prev + 1))}
                      disabled={currentPage === Math.ceil(totalRecords / recordsPerPage)}
                      className="px-3 py-2 bg-white/10 hover:bg-white/20 disabled:bg-white/5 disabled:text-white/30 rounded-lg text-white text-sm transition-colors disabled:cursor-not-allowed"
                    >
                      下一页
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <Trophy className="w-12 h-12 text-white/30 mx-auto mb-3" />
              <p className="text-white/60">暂无中奖记录</p>
            </div>
          )}
        </motion.div>

        {/* Quick Stats - 快速统计放在最下方 */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-white/20 mb-6 sm:mb-8"
        >
          <div className="flex items-center mb-4 sm:mb-6">
            <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-white mr-2" />
            <h3 className="text-white text-lg sm:text-xl font-bold">快速统计</h3>
          </div>
          
          {/* Statistics Items - 每行两项的简洁格式 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6">
            {/* 总参与人数 */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white/70 text-sm mb-1">总参与人数</p>
              <span className="text-white font-bold text-2xl">{stats.totalParticipants}</span>
            </div>
            
            {/* 奖品种类 */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white/70 text-sm mb-1">奖品种类</p>
              <span className="text-white font-bold text-2xl">{stats.totalPrizes}</span>
            </div>
            
            {/* 生成口令 */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white/70 text-sm mb-1">生成口令</p>
              <span className="text-white font-bold text-2xl">{stats.totalCodes}</span>
            </div>
            
            {/* 抽奖次数 */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white/70 text-sm mb-1">抽奖次数</p>
              <span className="text-white font-bold text-2xl">{stats.totalDraws}</span>
            </div>
            
            {/* 中奖人数 */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white/70 text-sm mb-1">中奖人数</p>
              <span className="text-white font-bold text-2xl">{stats.winners}</span>
            </div>
            
            {/* 已用口令 */}
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-white/70 text-sm mb-1">已用口令</p>
              <span className="text-white font-bold text-2xl">{stats.usedCodes}</span>
            </div>
          </div>

        </motion.div>


      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={handleCancelDelete}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-6 w-full max-w-md border border-white/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-400" />
              </div>
              <h3 className="text-white text-xl font-bold mb-2">确认删除</h3>
              <p className="text-white/70 mb-6">
                确定要删除 <span className="font-semibold text-white">{deletingRecord?.participant_name}</span> 的中奖记录吗？
                <br />
                <span className="text-sm">此操作无法撤销</span>
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={handleCancelDelete}
                  className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors"
                  disabled={deleting}
                >
                  取消
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={deleting}
                  className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deleting ? '删除中...' : '确认删除'}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}