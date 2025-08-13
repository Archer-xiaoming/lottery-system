import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Plus, Play, Pause, Square, Edit, Trash2, Calendar, Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { LotterySession, CreateSessionData, UpdateSessionData } from '../types/session'
import { toast } from 'sonner'

export default function AdminSessions() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<LotterySession[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingSession, setEditingSession] = useState<LotterySession | null>(null)
  const [formData, setFormData] = useState<CreateSessionData>({
    name: '',
    description: '',
    start_time: '',
    end_time: '',
    participant_count: 10,
    probability_mode: 'custom'
  })
  
  // 设置默认时间为当天
  const setDefaultTimes = () => {
    const now = new Date()
    const today = now.toISOString().slice(0, 16) // YYYY-MM-DDTHH:mm格式
    const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) // 默认7天后
    const endTime = endDate.toISOString().slice(0, 16)
    
    setFormData(prev => ({
      ...prev,
      start_time: today,
      end_time: endTime
    }))
  }
  
  // 快捷时间设置
  const setQuickTime = (days: number) => {
    const now = new Date()
    const startTime = now.toISOString().slice(0, 16)
    const endDate = new Date(now.getTime() + days * 24 * 60 * 60 * 1000)
    const endTime = endDate.toISOString().slice(0, 16)
    
    setFormData(prev => ({
      ...prev,
      start_time: startTime,
      end_time: endTime
    }))
  }
  const [sessionCodes, setSessionCodes] = useState<string[]>([])
  const [allSessionCodes, setAllSessionCodes] = useState<{[key: string]: string[]}>({})

  useEffect(() => {
    fetchSessions()
  }, [])

  // 获取所有场次的口令码
  const fetchAllSessionCodes = async () => {
    try {
      const { data, error } = await supabase
        .from('lottery_codes')
        .select('code, session_id')
        .order('created_at', { ascending: true })

      if (error) throw error
      
      const codesBySession: {[key: string]: string[]} = {}
      data?.forEach(item => {
        if (!codesBySession[item.session_id]) {
          codesBySession[item.session_id] = []
        }
        codesBySession[item.session_id].push(item.code)
      })
      
      setAllSessionCodes(codesBySession)
    } catch (error: any) {
      console.error('获取口令码失败:', error.message)
    }
  }

  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase
        .from('lottery_sessions')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setSessions(data || [])
      
      // 同时获取所有场次的口令码
      await fetchAllSessionCodes()
    } catch (error: any) {
      toast.error('获取场次列表失败: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      // 先创建场次，codes_generated设置为false
      const { data: sessionData, error } = await supabase
        .from('lottery_sessions')
        .insert([{
          ...formData,
          codes_generated: false // 先设置为false，生成成功后再更新
        }])
        .select()
        .single()

      if (error) throw error
      
      // 自动生成口令码
      if (sessionData) {
        const success = await generateCodesForNewSession(sessionData.id, formData.participant_count || 10, formData.name)
        if (success) {
          // 生成成功后更新codes_generated为true
          await supabase
            .from('lottery_sessions')
            .update({ codes_generated: true })
            .eq('id', sessionData.id)
        }
      }
      
      toast.success('场次创建成功，口令码已自动生成')
      setShowCreateModal(false)
      setFormData({ name: '', description: '', start_time: '', end_time: '', participant_count: 10, probability_mode: 'custom' })
      await fetchSessions() // 等待数据刷新完成
    } catch (error: any) {
      toast.error('创建场次失败: ' + error.message)
    }
  }

  const generateCodesForNewSession = async (sessionId: string, count: number, sessionName: string): Promise<boolean> => {
    try {
      // 先清除该场次的现有口令码
      await supabase
        .from('lottery_codes')
        .delete()
        .eq('session_id', sessionId)

      // 获取现有的所有口令码以避免重复
      const { data: existingCodes } = await supabase
        .from('lottery_codes')
        .select('code')
      
      const existingCodeSet = new Set(existingCodes?.map(item => item.code) || [])
      
      const codes = []
      const timestamp = Date.now().toString().slice(-6) // 使用时间戳后6位
      const prefix = sessionName?.slice(0, 2).toUpperCase() || 'SE'
      
      for (let i = 1; i <= count; i++) {
        let attempts = 0
        let code: string
        
        // 尝试生成唯一的口令码，最多尝试10次
        do {
          const randomSuffix = Math.random().toString(36).substring(2, 4).toUpperCase()
          code = `${prefix}${timestamp}${randomSuffix}${String(i).padStart(2, '0')}`
          attempts++
        } while (existingCodeSet.has(code) && attempts < 10)
        
        if (attempts >= 10) {
          throw new Error(`无法为第${i}个口令码生成唯一值`)
        }
        
        codes.push(code)
        existingCodeSet.add(code) // 添加到集合中避免本批次内重复
      }

      const { error } = await supabase
        .from('lottery_codes')
        .insert(codes.map(code => ({ code, session_id: sessionId })))

      if (error) throw error
        
      console.log(`成功为场次 ${sessionName} 生成 ${count} 个口令码`)
      return true
    } catch (error: any) {
      console.error('自动生成口令码失败:', error.message)
      toast.error('口令码生成失败: ' + error.message)
      return false
    }
  }

  const handleUpdateSession = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingSession) return

    try {
      const updateData: UpdateSessionData = {
        name: formData.name,
        description: formData.description,
        start_time: formData.start_time || null,
        end_time: formData.end_time || null
      }

      const { error } = await supabase
        .from('lottery_sessions')
        .update(updateData)
        .eq('id', editingSession.id)

      if (error) throw error
      
      toast.success('场次更新成功')
      setShowEditModal(false)
      setEditingSession(null)
      setFormData({ name: '', description: '', start_time: '', end_time: '', participant_count: 10, probability_mode: 'custom' })
      await fetchSessions() // 等待数据刷新完成
    } catch (error: any) {
      toast.error('更新场次失败: ' + error.message)
    }
  }

  const handleStatusChange = async (sessionId: string, newStatus: 'active' | 'inactive' | 'ended') => {
    try {
      // 检查当前场次状态，防止已结束场次被重新激活
      const { data: currentSession } = await supabase
        .from('lottery_sessions')
        .select('status')
        .eq('id', sessionId)
        .single()

      if (currentSession?.status === 'ended' && newStatus === 'active') {
        toast.error('已结束的场次不能重新激活')
        return
      }

      // 如果要激活场次，只将其他活跃场次设为非活跃状态，保持已结束场次的状态
      if (newStatus === 'active') {
        await supabase
          .from('lottery_sessions')
          .update({ status: 'inactive' })
          .neq('id', sessionId)
          .eq('status', 'active') // 只更新当前活跃的场次
      }

      const { error } = await supabase
        .from('lottery_sessions')
        .update({ status: newStatus })
        .eq('id', sessionId)

      if (error) throw error
      
      const statusText = newStatus === 'active' ? '激活' : newStatus === 'ended' ? '结束' : '停用'
      toast.success(`场次${statusText}成功`)
      await fetchSessions() // 等待数据刷新完成
    } catch (error: any) {
      toast.error('状态更新失败: ' + error.message)
    }
  }

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null)

  const handleDeleteSession = async () => {
    if (!deletingSessionId) return

    try {
      // 1. 先删除关联的抽奖记录
      const { error: recordsError } = await supabase
        .from('lottery_records')
        .delete()
        .eq('session_id', deletingSessionId)

      if (recordsError) {
        console.error('删除抽奖记录失败:', recordsError)
        toast.error('删除抽奖记录失败，请重试')
        return
      }

      // 2. 再删除关联的口令码
      const { error: codesError } = await supabase
        .from('lottery_codes')
        .delete()
        .eq('session_id', deletingSessionId)

      if (codesError) {
        console.error('删除口令码失败:', codesError)
        toast.error('删除口令码失败，请重试')
        return
      }

      // 3. 最后删除场次
      const { error: sessionError } = await supabase
        .from('lottery_sessions')
        .delete()
        .eq('id', deletingSessionId)

      if (sessionError) {
        console.error('删除场次失败:', sessionError)
        toast.error('删除场次失败，请重试')
        return
      }
      
      // 先关闭模态框和清理状态
      setShowDeleteModal(false)
      setDeletingSessionId(null)
      
      // 更新本地状态 - 从列表中移除已删除的场次
      setSessions(prev => prev.filter(session => session.id !== deletingSessionId))
      
      // 清理相关的口令码缓存
      setAllSessionCodes(prev => {
        const newCodes = { ...prev }
        delete newCodes[deletingSessionId]
        return newCodes
      })
      
      toast.success('场次删除成功')
    } catch (error: any) {
      console.error('删除操作失败:', error)
      toast.error('删除场次失败，请重试')
    }
  }

  const openDeleteModal = (sessionId: string) => {
    setDeletingSessionId(sessionId)
    setShowDeleteModal(true)
  }

  const openEditModal = async (session: LotterySession) => {
    setEditingSession(session)
    setFormData({
      name: session.name,
      description: session.description || '',
      start_time: session.start_time ? new Date(session.start_time).toISOString().slice(0, 16) : '',
      end_time: session.end_time ? new Date(session.end_time).toISOString().slice(0, 16) : '',
      participant_count: session.participant_count || 10,
      probability_mode: session.probability_mode || 'custom'
    })
    
    // 获取该场次的口令码
    await fetchSessionCodes(session.id)
    setShowEditModal(true)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500'
      case 'ended': return 'bg-gray-500'
      default: return 'bg-yellow-500'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return '进行中'
      case 'ended': return '已结束'
      default: return '未开始'
    }
  }

  const fetchSessionCodes = async (sessionId: string) => {
    try {
      const { data, error } = await supabase
        .from('lottery_codes')
        .select('code')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })

      if (error) throw error
      setSessionCodes(data?.map(item => item.code) || [])
    } catch (error: any) {
      toast.error('获取口令码失败: ' + error.message)
      setSessionCodes([])
    }
  }



  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="p-2 bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">场次管理</h1>
            <p className="text-white/70 mt-1">管理抽奖场次的开始和结束</p>
          </div>
        </div>
        <button
          onClick={() => {
            setShowCreateModal(true)
            setDefaultTimes() // 自动设置默认时间
          }}
          className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-xl transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>创建场次</span>
        </button>
      </div>

      {/* Sessions List */}
      <div className="grid gap-6">
        {sessions.map((session) => (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-6 border border-white/20"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1 mb-4 sm:mb-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-3 mb-2">
                  <h3 className="text-lg sm:text-xl font-semibold text-white mb-2 sm:mb-0">{session.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-white text-sm self-start ${getStatusColor(session.status)}`}>
                    {getStatusText(session.status)}
                  </span>
                </div>
                {session.description && (
                  <p className="text-white/70 mb-3">{session.description}</p>
                )}
                <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-6 space-y-1 sm:space-y-0 text-white/60 text-sm mb-3">
                  {session.start_time && (
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>开始: {new Date(session.start_time).toLocaleString()}</span>
                    </div>
                  )}
                  {session.end_time && (
                    <div className="flex items-center space-x-1">
                      <Clock className="w-4 h-4" />
                      <span>结束: {new Date(session.end_time).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex items-center space-x-1">
                    <span>参与人数: {session.participant_count || 0}</span>
                  </div>
                </div>
                
                {/* 口令码显示区域 */}
                {allSessionCodes[session.id] && allSessionCodes[session.id].length > 0 && (
                  <div className="mb-3">
                    <div className="text-white/70 text-sm mb-2 font-medium">口令码 ({allSessionCodes[session.id].length}个):</div>
                    <div className="bg-white/5 rounded-lg p-3 max-h-24 overflow-y-auto">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {allSessionCodes[session.id].map((code, index) => (
                          <div key={index} className="text-white/80 text-xs font-mono bg-white/10 px-2 py-1 rounded text-center">
                            {code}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                {/* 如果没有口令码，显示提示 */}
                {(!allSessionCodes[session.id] || allSessionCodes[session.id].length === 0) && (
                  <div className="mb-3">
                    <div className="text-white/50 text-sm bg-white/5 rounded-lg p-3 text-center">
                      {session.codes_generated ? '暂无口令码' : '口令码未生成'}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {session.status === 'inactive' && (
                  <button
                    onClick={() => handleStatusChange(session.id, 'active')}
                    className="p-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
                    title="开始场次"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                )}
                {session.status === 'active' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(session.id, 'inactive')}
                      className="p-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition-colors"
                      title="暂停场次"
                    >
                      <Pause className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleStatusChange(session.id, 'ended')}
                      className="p-2 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
                      title="结束场次"
                    >
                      <Square className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => openEditModal(session)}
                  className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                  title="编辑场次"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    console.log('🔥 场次删除按钮被点击!', session.id);
                    console.log('🎯 场次信息:', session);
                    alert('场次删除按钮被点击: ' + session.name);
                    openDeleteModal(session.id)
                  }}
                  className="p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                  title="删除场次"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {sessions.length === 0 && (
        <div className="text-center py-12">
          <div className="text-white/50 text-lg">暂无抽奖场次</div>
          <p className="text-white/30 mt-2">点击上方按钮创建第一个场次</p>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-6 w-full max-w-md border border-white/20"
          >
            <h2 className="text-xl font-semibold text-white mb-4">创建新场次</h2>
            <form onSubmit={handleCreateSession} className="space-y-4">
              <div>
                <label className="block text-white/70 text-sm mb-2">场次名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
                  placeholder="输入场次名称"
                />
              </div>

              <div>
                <label className="block text-white/70 text-sm mb-2">场次描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 resize-none"
                  placeholder="输入场次描述（可选）"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">时间设置</label>
                <div className="space-y-3">
                  <div className="flex space-x-2">
                    <button
                      type="button"
                      onClick={() => setQuickTime(7)}
                      className="px-3 py-2 bg-blue-500/20 text-blue-300 rounded-lg hover:bg-blue-500/30 transition-colors text-sm"
                    >
                      7天
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickTime(30)}
                      className="px-3 py-2 bg-blue-500/20 text-blue-300 rounded-lg hover:bg-blue-500/30 transition-colors text-sm"
                    >
                      30天
                    </button>
                    <button
                      type="button"
                      onClick={setDefaultTimes}
                      className="px-3 py-2 bg-green-500/20 text-green-300 rounded-lg hover:bg-green-500/30 transition-colors text-sm"
                    >
                      重置为今天
                    </button>
                  </div>
                  <div>
                    <label className="block text-white/50 text-xs mb-1">开始时间</label>
                    <input
                      type="datetime-local"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400"
                    />
                  </div>
                  <div>
                    <label className="block text-white/50 text-xs mb-1">结束时间</label>
                    <input
                      type="datetime-local"
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">参与人数</label>
                <input
                  type="number"
                  value={formData.participant_count}
                  onChange={(e) => setFormData({ ...formData, participant_count: parseInt(e.target.value) || 0 })}
                  min="1"
                  max="1000"
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400"
                  placeholder="输入参与人数"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false)
                    setFormData({ name: '', description: '', start_time: '', end_time: '', participant_count: 10, probability_mode: 'custom' })
                  }}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors"
                >
                  创建
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {showEditModal && editingSession && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-6 w-full max-w-md border border-white/20"
          >
            <h2 className="text-xl font-semibold text-white mb-4">编辑场次</h2>
            <form onSubmit={handleUpdateSession} className="space-y-4">
              <div>
                <label className="block text-white/70 text-sm mb-2">场次名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400"
                  placeholder="输入场次名称"
                />
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">场次描述</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 resize-none"
                  placeholder="输入场次描述（可选）"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">开始时间</label>
                <input
                  type="datetime-local"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">结束时间</label>
                <input
                  type="datetime-local"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400"
                />
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">参与人数</label>
                <input
                  type="number"
                  value={formData.participant_count}
                  onChange={(e) => setFormData({ ...formData, participant_count: parseInt(e.target.value) || 0 })}
                  min="1"
                  max="1000"
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-400"
                  placeholder="输入参与人数"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-white/70 text-sm">口令码管理</label>
                </div>
                {sessionCodes.length > 0 ? (
                  <div className="bg-white/5 rounded-lg p-3 max-h-32 overflow-y-auto">
                    <div className="grid grid-cols-3 gap-2">
                      {sessionCodes.map((code, index) => (
                        <div key={index} className="text-white/80 text-sm font-mono bg-white/10 px-2 py-1 rounded">
                          {code}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-white/50 text-sm bg-white/5 rounded-lg p-3 text-center">
                    暂无口令码
                  </div>
                )}
              </div>
              <div className="flex space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false)
                    setEditingSession(null)
                    setFormData({ name: '', description: '', start_time: '', end_time: '', participant_count: 10, probability_mode: 'custom' })
                    setSessionCodes([])
                  }}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors"
                >
                  更新
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white/10 backdrop-blur-md rounded-2xl p-6 w-full max-w-md border border-white/20"
          >
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100/20 mb-4">
                <Trash2 className="h-6 w-6 text-red-400" />
              </div>
              <h3 className="text-lg font-medium text-white mb-2">
                确认删除场次
              </h3>
              <p className="text-white/70 mb-6">
                此操作不可恢复，将同时删除该场次的所有口令码。确定要继续吗？
              </p>
              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeleteModal(false)
                    setDeletingSessionId(null)
                  }}
                  className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleDeleteSession}
                  className="flex-1 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors"
                >
                  确认删除
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}