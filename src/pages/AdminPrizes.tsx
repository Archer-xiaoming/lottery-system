import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { supabase, Prize } from '../lib/supabase'
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2, 
  Search,
  Gift,
  Package,
  Image as ImageIcon
} from 'lucide-react'

export default function AdminPrizes() {
  const navigate = useNavigate()
  const [prizes, setPrizes] = useState<Prize[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingPrize, setEditingPrize] = useState<Prize | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    total_quantity: 1,
    remaining_quantity: 1,
    image_url: ''
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletingPrize, setDeletingPrize] = useState<Prize | null>(null)


  useEffect(() => {
    fetchPrizes()

  }, [])

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setPreviewUrl(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  // Convert file to base64 for storage
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = error => reject(error)
    })
  }

  const fetchPrizes = async () => {
    try {
      const { data, error } = await supabase
        .from('prizes')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setPrizes(data || [])
    } catch (error) {
      console.error('Failed to fetch prizes:', error)
    } finally {
      setLoading(false)
    }
  }



  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    setSubmitting(true)
    try {
      // Handle image upload
      let imageUrl = formData.image_url.trim() || null
      if (selectedFile) {
        imageUrl = await fileToBase64(selectedFile)
      }

      const prizeData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        total_quantity: formData.total_quantity,
        remaining_quantity: editingPrize ? 
          editingPrize.remaining_quantity + (formData.total_quantity - editingPrize.total_quantity) :
          formData.remaining_quantity,
        image_url: imageUrl
      }

      if (editingPrize) {
        // Update existing prize
        const { error } = await supabase
          .from('prizes')
          .update(prizeData)
          .eq('id', editingPrize.id)

        if (error) throw error
      } else {
        // Add new prize
        const { error } = await supabase
          .from('prizes')
          .insert(prizeData)

        if (error) throw error
      }

      await fetchPrizes()
      setShowAddModal(false)
      setEditingPrize(null)
      setFormData({
        name: '',
        description: '',
        total_quantity: 1,
        remaining_quantity: 1,
        image_url: ''
      })
      setSelectedFile(null)
      setPreviewUrl('')
    } catch (error) {
      console.error('Failed to save prize:', error)
      alert('保存失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (prize: Prize) => {
    setEditingPrize(prize)
    setFormData({
      name: prize.name,
      description: prize.description || '',
      total_quantity: prize.total_quantity,
      remaining_quantity: prize.remaining_quantity,
      image_url: prize.image_url || ''
    })
    setSelectedFile(null)
    setPreviewUrl(prize.image_url || '')
    setShowAddModal(true)
  }

  const handleDelete = (prize: Prize) => {
    setDeletingPrize(prize)
    setShowDeleteModal(true)
  }

  const handleConfirmDelete = async () => {
    if (!deletingPrize) return

    try {
      const { error } = await supabase
        .from('prizes')
        .delete()
        .eq('id', deletingPrize.id)

      if (error) throw error
      
      // 重新获取数据
      await fetchPrizes()
      
      // 关闭弹窗并重置状态
      setShowDeleteModal(false)
      setDeletingPrize(null)
      
      // 显示成功提示
      alert('奖品删除成功')
    } catch (error) {
      console.error('Failed to delete prize:', error)
      alert('删除失败，请重试')
      // 发生错误时也要关闭弹窗
      setShowDeleteModal(false)
      setDeletingPrize(null)
    }
  }



  const filteredPrizes = prizes.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  )



  return (
    <div className="min-h-screen p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-between items-center mb-8"
        >
          <div className="flex items-center">
            <button
              onClick={() => navigate('/admin/dashboard')}
              className="p-2 bg-white/10 backdrop-blur-sm rounded-lg text-white hover:bg-white/20 transition-colors mr-4"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">奖品管理</h1>
              <p className="text-white/70">管理抽奖奖品</p>
            </div>
          </div>
        </motion.div>



        {/* Actions */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-4 mb-6"
        >
          <button
            onClick={() => {
              setEditingPrize(null)
              setFormData({
                name: '',
                description: '',
                total_quantity: 1,
                remaining_quantity: 1,
                image_url: ''
              })
              setSelectedFile(null)
              setPreviewUrl('')
              setShowAddModal(true)
            }}
            className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>添加奖品</span>
          </button>
          

        </motion.div>
        


        {/* Search */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-white/50 w-5 h-5" />
            <input
              type="text"
              placeholder="搜索奖品名称或描述..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white/10 backdrop-blur-sm border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:bg-white/20 transition-all"
            />
          </div>
        </motion.div>

        {/* Prizes Grid */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {loading ? (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-8 text-center">
              <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-white/70">加载中...</p>
            </div>
          ) : filteredPrizes.length === 0 ? (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 p-8 text-center">
              <Gift className="w-16 h-16 text-white/30 mx-auto mb-4" />
              <p className="text-white/70 text-lg mb-2">暂无奖品</p>
              <p className="text-white/50">点击"添加奖品"开始添加奖品</p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {filteredPrizes.map((prize, index) => (
                <motion.div
                  key={prize.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 overflow-hidden hover:bg-white/15 transition-colors"
                >
                  {/* Prize Image */}
                  <div className="h-48 bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center relative">
                    {prize.image_url ? (
                      <img 
                        src={prize.image_url} 
                        alt={prize.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = 'none'
                          const parent = (e.target as HTMLImageElement).parentElement
                          if (parent) {
                            const icon = document.createElement('div')
                            icon.innerHTML = '<svg class="w-16 h-16 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clip-rule="evenodd"></path></svg>'
                            parent.appendChild(icon)
                          }
                        }}
                      />
                    ) : (
                      <Gift className="w-16 h-16 text-white" />
                    )}
                    
                    {/* Remaining quantity badge */}
                    <div className="absolute top-2 right-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
                      <span className="text-white text-sm font-semibold">
                        剩余 {prize.remaining_quantity}
                      </span>
                    </div>
                  </div>
                  
                  {/* Prize Info */}
                  <div className="p-4 sm:p-6">
                    <h3 className="text-white font-bold text-base sm:text-lg mb-2">{prize.name}</h3>
                    {prize.description && (
                      <p className="text-white/70 text-xs sm:text-sm mb-4 line-clamp-2">{prize.description}</p>
                    )}
                    
                    <div className="space-y-3 mb-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-white/70">
                          <Package className="w-4 h-4 mr-2" />
                          <span className="text-sm">总数量</span>
                        </div>
                        <span className="text-white font-semibold">{prize.total_quantity}</span>
                      </div>
                      

                      
                      {/* Progress bar */}
                      <div>
                        <div className="flex justify-between text-xs text-white/70 mb-1">
                          <span>已使用</span>
                          <span>{prize.total_quantity - prize.remaining_quantity}/{prize.total_quantity}</span>
                        </div>
                        <div className="w-full bg-white/20 rounded-full h-2">
                          <div 
                            className="bg-gradient-to-r from-blue-400 to-blue-500 h-2 rounded-full transition-all duration-500"
                            style={{ 
                              width: `${prize.total_quantity > 0 ? ((prize.total_quantity - prize.remaining_quantity) / prize.total_quantity) * 100 : 0}%` 
                            }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                      <button
                        onClick={() => handleEdit(prize)}
                        className="flex-1 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center space-x-2"
                      >
                        <Edit className="w-4 h-4" />
                        <span>编辑</span>
                      </button>
                      <button
                        onClick={() => handleDelete(prize)}
                        className="flex-1 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center space-x-2"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>删除</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {showAddModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setShowAddModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white/10 backdrop-blur-md rounded-2xl p-6 w-full max-w-lg border border-white/20 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-bold text-white mb-6">
                {editingPrize ? '编辑奖品' : '添加奖品'}
              </h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-white/70 text-sm mb-2">奖品名称 *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:bg-white/20 transition-all"
                    placeholder="请输入奖品名称"
                  />
                </div>
                
                <div>
                  <label className="block text-white/70 text-sm mb-2">奖品描述</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:bg-white/20 transition-all resize-none"
                    placeholder="请输入奖品描述（可选）"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white/70 text-sm mb-2">总数量 *</label>
                    <input
                      type="number"
                      min="1"
                      value={formData.total_quantity}
                      onChange={(e) => {
                        const total = parseInt(e.target.value) || 1
                        setFormData({ 
                          ...formData, 
                          total_quantity: total,
                          remaining_quantity: editingPrize ? 
                            Math.max(0, editingPrize.remaining_quantity + (total - editingPrize.total_quantity)) :
                            total
                        })
                      }}
                      required
                      className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:border-blue-400 focus:bg-white/20 transition-all"
                    />
                  </div>
                  

                </div>
                
                <div>
                  <label className="block text-white/70 text-sm mb-2">奖品图片</label>
                  <div className="space-y-3">
                    {/* File Upload */}
                    <div className="relative">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        id="image-upload"
                      />
                      <div className="flex items-center justify-center w-full h-32 bg-white/10 border-2 border-dashed border-white/30 rounded-xl hover:bg-white/15 transition-colors cursor-pointer">
                        <div className="text-center">
                          <ImageIcon className="w-8 h-8 text-white/50 mx-auto mb-2" />
                          <p className="text-white/70 text-sm">
                            {selectedFile ? selectedFile.name : '点击上传图片或拖拽到此处'}
                          </p>
                          <p className="text-white/50 text-xs mt-1">支持 JPG、PNG、GIF 格式</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Image Preview */}
                    {(previewUrl || formData.image_url) && (
                      <div className="relative">
                        <img 
                          src={previewUrl || formData.image_url} 
                          alt="预览" 
                          className="w-full h-32 object-cover rounded-xl border border-white/20"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null)
                            setPreviewUrl('')
                            setFormData({ ...formData, image_url: '' })
                          }}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors"
                        >
                          ×
                        </button>
                      </div>
                    )}
                    
                    {/* URL Input as fallback */}
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => {
                          const url = prompt('请输入图片URL:')
                          if (url) {
                            setFormData({ ...formData, image_url: url })
                            setPreviewUrl(url)
                            setSelectedFile(null)
                          }
                        }}
                        className="text-white/70 text-sm hover:text-white transition-colors underline"
                      >
                        或者输入图片URL
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="flex space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {submitting ? '保存中...' : '保存'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => {
              setShowDeleteModal(false)
              setDeletingPrize(null)
            }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white/10 backdrop-blur-md rounded-2xl p-6 w-full max-w-md border border-white/20"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-red-500/20 mb-4">
                  <Trash2 className="h-6 w-6 text-red-400" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">
                  确认删除奖品
                </h3>
                <p className="text-white/70 mb-6">
                  确定要删除奖品「{deletingPrize?.name}」吗？此操作不可恢复。
                </p>
                <div className="flex space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteModal(false)
                      setDeletingPrize(null)
                    }}
                    className="flex-1 py-3 bg-white/10 text-white rounded-xl hover:bg-white/20 transition-colors"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="flex-1 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors"
                  >
                    确认删除
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  )
}