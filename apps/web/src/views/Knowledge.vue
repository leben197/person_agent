<script setup lang="ts">
import { computed, ref } from 'vue'
import TopBar from '../components/TopBar.vue'
import type { KnowledgeItem } from '../types'

const items = ref<KnowledgeItem[]>([
  {
    id: '1',
    title: '猫咪喂食指南',
    content: '成年猫每天喂食2次，早晚各一次。干粮和湿粮搭配...',
    category: '宠物护理',
    createdAt: '2026-05-28',
  },
  {
    id: '2',
    title: '扫地机器人使用说明',
    content: '首次使用请充电4小时，连接App后配置地图...',
    category: '家电使用',
    createdAt: '2026-05-27',
  },
])

const activeCategory = ref<string>('全部')
const searchQuery = ref('')
const showUpload = ref(false)
const newItem = ref({ title: '', content: '', category: '' })

const categories = computed(() => {
  const cats = ['全部', ...new Set(items.value.map((i) => i.category))]
  return cats
})

const filteredItems = computed(() => {
  let result = items.value
  if (activeCategory.value !== '全部') {
    result = result.filter((i) => i.category === activeCategory.value)
  }
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(
      (i) => i.title.toLowerCase().includes(q) || i.content.toLowerCase().includes(q)
    )
  }
  return result
})

function addKnowledge() {
  if (!newItem.value.title || !newItem.value.content) return
  items.value.push({
    id: Date.now().toString(),
    title: newItem.value.title,
    content: newItem.value.content,
    category: newItem.value.category || '未分类',
    createdAt: new Date().toISOString().slice(0, 10),
  })
  newItem.value = { title: '', content: '', category: '' }
  showUpload.value = false
}

function deleteItem(id: string) {
  items.value = items.value.filter((i) => i.id !== id)
}

const fileInput = ref<HTMLInputElement | null>(null)

function handleFileUpload() {
  // 实际项目中使用 API 上传文件
  alert('文件上传功能将在接入后端后实现')
}
</script>

<template>
  <div class="h-screen flex flex-col bg-bg-page">
    <TopBar title="AI 智能助手" />
    <div class="knowledge-view flex-1 overflow-y-auto">
    <div class="knowledge-header">
      <div>
        <h1>知识库</h1>
        <p class="subtitle">管理 Agent 可以检索的知识内容</p>
      </div>
      <button class="primary-btn" @click="showUpload = !showUpload">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
        添加知识
      </button>
    </div>

    <!-- 添加入口 -->
    <Transition name="slide">
      <div v-if="showUpload" class="upload-card">
        <h3>手动添加知识</h3>
        <div class="field">
          <input v-model="newItem.title" class="field-input" placeholder="标题" />
        </div>
        <div class="field">
          <input v-model="newItem.category" class="field-input" placeholder="分类（如：宠物护理）" />
        </div>
        <div class="field">
          <textarea v-model="newItem.content" class="field-textarea" rows="5" placeholder="知识内容..."></textarea>
        </div>
        <div class="upload-actions">
          <button class="save-btn" @click="addKnowledge">保存</button>
          <button class="cancel-btn" @click="showUpload = false">取消</button>
        </div>

        <div class="divider"><span>或</span></div>

        <div class="file-upload-area" @click="fileInput?.click()">
          <input ref="fileInput" type="file" hidden multiple @change="handleFileUpload" />
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          <p>点击上传文件（PDF、TXT、Markdown）</p>
        </div>
      </div>
    </Transition>

    <!-- 搜索和分类 -->
    <div class="toolbar">
      <div class="search-box">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <input v-model="searchQuery" class="search-input" placeholder="搜索知识..." />
      </div>
      <div class="category-tabs">
        <button
          v-for="cat in categories"
          :key="cat"
          class="category-tab"
          :class="{ active: activeCategory === cat }"
          @click="activeCategory = cat"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- 知识列表 -->
    <div class="knowledge-list">
      <div v-for="item in filteredItems" :key="item.id" class="knowledge-card">
        <div class="card-top">
          <span class="card-category">{{ item.category }}</span>
          <span class="card-date">{{ item.createdAt }}</span>
        </div>
        <h3 class="card-title">{{ item.title }}</h3>
        <p class="card-content">{{ item.content }}</p>
        <div class="card-actions">
          <button class="card-btn" @click="deleteItem(item.id)">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M5 4V2.5A1.5 1.5 0 016.5 1h3A1.5 1.5 0 0111 2.5V4M13 6v7.5A1.5 1.5 0 0111.5 15h-7A1.5 1.5 0 013 13.5V6" stroke="currentColor" stroke-width="1.5"/>
            </svg>
            删除
          </button>
        </div>
      </div>

      <div v-if="filteredItems.length === 0" class="empty-state">
        <p>暂无知识内容</p>
      </div>
    </div>
  </div>
</div>
</template>

<style scoped>
.knowledge-view {
  max-width: 800px;
  margin: 0 auto;
  padding: 32px 24px 80px;
  height: 100vh;
  overflow-y: auto;
}

.knowledge-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.knowledge-header h1 {
  font-size: 22px;
  font-weight: 700;
  color: #1a1a1a;
}

.subtitle {
  font-size: 13px;
  color: #888;
  margin-top: 4px;
}

.primary-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
}

.primary-btn:hover {
  background: #1d4ed8;
}

.upload-card {
  background: #f8f9fa;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
}

.upload-card h3 {
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 12px;
}

.field {
  margin-bottom: 12px;
}

.field-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s;
  background: #fff;
}

.field-input:focus {
  border-color: #2563eb;
}

.field-textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  outline: none;
  resize: vertical;
  font-family: inherit;
  line-height: 1.6;
  background: #fff;
}

.field-textarea:focus {
  border-color: #2563eb;
}

.upload-actions {
  display: flex;
  gap: 8px;
}

.save-btn {
  padding: 8px 20px;
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}

.save-btn:hover {
  background: #1d4ed8;
}

.cancel-btn {
  padding: 8px 20px;
  background: none;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  color: #666;
}

.divider {
  text-align: center;
  margin: 16px 0;
  position: relative;
}

.divider::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: #e5e7eb;
}

.divider span {
  position: relative;
  background: #f8f9fa;
  padding: 0 12px;
  color: #999;
  font-size: 12px;
}

.file-upload-area {
  border: 2px dashed #e5e7eb;
  border-radius: 8px;
  padding: 24px;
  text-align: center;
  cursor: pointer;
  color: #999;
  transition: all 0.15s;
}

.file-upload-area:hover {
  border-color: #2563eb;
  color: #2563eb;
  background: #f0f4ff;
}

.file-upload-area svg {
  margin-bottom: 8px;
}

.file-upload-area p {
  font-size: 13px;
}

.toolbar {
  margin-bottom: 20px;
}

.search-box {
  position: relative;
  margin-bottom: 12px;
}

.search-box svg {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #999;
}

.search-input {
  width: 100%;
  padding: 8px 12px 8px 34px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s;
  background: #fff;
}

.search-input:focus {
  border-color: #2563eb;
}

.category-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.category-tab {
  padding: 4px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  font-size: 12px;
  background: #fff;
  color: #666;
  cursor: pointer;
  transition: all 0.15s;
}

.category-tab.active {
  background: #2563eb;
  color: #fff;
  border-color: #2563eb;
}

.category-tab:hover:not(.active) {
  border-color: #2563eb;
  color: #2563eb;
}

.knowledge-list {
  display: grid;
  gap: 12px;
}

.knowledge-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 16px;
  transition: box-shadow 0.15s;
}

.knowledge-card:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

.card-top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.card-category {
  font-size: 11px;
  color: #2563eb;
  background: #dbeafe;
  padding: 2px 8px;
  border-radius: 4px;
}

.card-date {
  font-size: 11px;
  color: #aaa;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #1a1a1a;
  margin-bottom: 6px;
}

.card-content {
  font-size: 13px;
  color: #666;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-actions {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}

.card-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: none;
  border: none;
  font-size: 12px;
  color: #999;
  cursor: pointer;
  border-radius: 4px;
}

.card-btn:hover {
  background: #fee2e2;
  color: #ef4444;
}

.empty-state {
  text-align: center;
  padding: 48px;
  color: #aaa;
  font-size: 14px;
}

.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}
.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
