<script setup lang="ts">
import { ref } from 'vue'
import { useSettingsStore } from '../stores/settings'

const settings = useSettingsStore()
const activeTab = ref<'agent' | 'personal'>('agent')
const savedToast = ref(false)

function showSavedToast() {
  savedToast.value = true
  setTimeout(() => { savedToast.value = false }, 2000)
}

function onSave() {
  settings.saveToLocal()
  showSavedToast()
}

// 宠物表单
const newPet = ref({ name: '', type: '', breed: '', age: 0, notes: '' })
const showPetForm = ref(false)

function addPet() {
  if (!newPet.value.name) return
  settings.addPet({ ...newPet.value })
  newPet.value = { name: '', type: '', breed: '', age: 0, notes: '' }
  showPetForm.value = false
  showSavedToast()
}

// 家人表单
const newFamily = ref({ name: '', relation: '', contactInterval: '', notes: '' })
const showFamilyForm = ref(false)

function addFamily() {
  if (!newFamily.value.name) return
  settings.addFamilyMember({ ...newFamily.value })
  newFamily.value = { name: '', relation: '', contactInterval: '', notes: '' }
  showFamilyForm.value = false
  showSavedToast()
}
</script>

<template>
  <div class="settings-view">
    <div class="settings-header">
      <h1>配置中心</h1>
      <p class="subtitle">管理 Agent 行为和你的个人信息</p>
    </div>

    <div class="tabs">
      <button
        class="tab"
        :class="{ active: activeTab === 'agent' }"
        @click="activeTab = 'agent'"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="2.5" stroke="currentColor" stroke-width="1.5"/>
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2M2.5 2.5l1.5 1.5M12 12l1.5 1.5M2.5 13.5l1.5-1.5M12 4l1.5-1.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        Agent 配置
      </button>
      <button
        class="tab"
        :class="{ active: activeTab === 'personal' }"
        @click="activeTab = 'personal'"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="5" r="3" stroke="currentColor" stroke-width="1.5"/>
          <path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        个人资料
      </button>
    </div>

    <!-- Agent 配置 -->
    <div v-if="activeTab === 'agent'" class="settings-content">
      <section class="section">
        <h2 class="section-title">模型配置</h2>

        <div class="field">
          <label class="field-label">API 地址</label>
          <input
            v-model="settings.saved.apiEndpoint"
            class="field-input"
            placeholder="https://api.openai.com/v1/chat/completions"
            @change="onSave"
          />
          <p class="field-hint">支持任意兼容 OpenAI 格式的 API 端点</p>
        </div>

        <div class="field">
          <label class="field-label">API Key</label>
          <input
            v-model="settings.saved.apiKey"
            class="field-input"
            type="password"
            placeholder="sk-..."
            @change="onSave"
          />
          <p class="field-hint">API 密钥，仅存储在你本地</p>
        </div>

        <div class="field">
          <label class="field-label">模型</label>
          <select v-model="settings.saved.model" class="field-select" @change="onSave">
            <option value="gpt-4o">GPT-4o</option>
            <option value="gpt-4o-mini">GPT-4o Mini</option>
            <option value="gpt-4-turbo">GPT-4 Turbo</option>
            <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
            <option value="claude-3-opus-20240229">Claude 3 Opus</option>
            <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
            <option value="deepseek-chat">DeepSeek Chat</option>
            <option value="qwen2.5:7b">Qwen 2.5 (本地)</option>
          </select>
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">参数调节</h2>

        <div class="field">
          <label class="field-label">温度 (Temperature) <span class="field-value">{{ settings.saved.temperature }}</span></label>
          <input
            v-model.number="settings.saved.temperature"
            class="field-range"
            type="range"
            min="0"
            max="2"
            step="0.1"
            @change="onSave"
          />
          <div class="range-labels">
            <span>精确</span>
            <span>创造</span>
          </div>
        </div>

        <div class="field">
          <label class="field-label">最大 Token 数 <span class="field-value">{{ settings.saved.maxTokens }}</span></label>
          <input
            v-model.number="settings.saved.maxTokens"
            class="field-range"
            type="range"
            min="256"
            max="8192"
            step="256"
            @change="onSave"
          />
        </div>

        <div class="field">
          <label class="field-label">Top-P <span class="field-value">{{ settings.saved.topP }}</span></label>
          <input
            v-model.number="settings.saved.topP"
            class="field-range"
            type="range"
            min="0"
            max="1"
            step="0.05"
            @change="onSave"
          />
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">系统提示词</h2>
        <div class="field">
          <textarea
            v-model="settings.saved.systemPrompt"
            class="field-textarea"
            rows="12"
            @change="onSave"
          ></textarea>
          <p class="field-hint">系统提示词定义了 Agent 的角色和行为方式</p>
        </div>
      </section>
    </div>

    <!-- 个人资料 -->
    <div v-if="activeTab === 'personal'" class="settings-content">
      <section class="section">
        <h2 class="section-title">基本信息</h2>

        <div class="field">
          <label class="field-label">你的名字</label>
          <input
            v-model="settings.personalInfo.name"
            class="field-input"
            placeholder="输入你的名字"
            @change="onSave"
          />
        </div>

        <div class="field">
          <label class="field-label">日常安排</label>
          <textarea
            v-model="settings.personalInfo.dailySchedule"
            class="field-textarea"
            rows="3"
            placeholder="例如：早上9点上班，中午午休1小时，晚上7点下班..."
            @change="onSave"
          ></textarea>
        </div>

        <div class="field">
          <label class="field-label">习惯与偏好</label>
          <div class="tags">
            <span
              v-for="(habit, i) in settings.personalInfo.habits"
              :key="i"
              class="tag"
            >
              {{ habit }}
              <button class="tag-remove" @click="settings.personalInfo.habits.splice(i, 1); onSave()">×</button>
            </span>
            <input
              class="tag-input"
              placeholder="输入习惯，按回车添加"
              @keydown.enter="(e) => {
                const el = e.target as HTMLInputElement
                if (el.value.trim()) {
                  settings.personalInfo.habits.push(el.value.trim())
                  el.value = ''
                  onSave()
                }
              }"
            />
          </div>
        </div>
      </section>

      <section class="section">
        <h2 class="section-title">
          宠物信息
          <button class="add-btn" @click="showPetForm = !showPetForm">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            添加宠物
          </button>
        </h2>

        <div v-if="showPetForm" class="form-card">
          <div class="form-row">
            <input v-model="newPet.name" class="field-input" placeholder="名字" />
            <select v-model="newPet.type" class="field-select">
              <option value="猫">猫</option>
              <option value="狗">狗</option>
              <option value="其他">其他</option>
            </select>
          </div>
          <div class="form-row">
            <input v-model="newPet.breed" class="field-input" placeholder="品种" />
            <input v-model.number="newPet.age" class="field-input" type="number" placeholder="年龄" />
          </div>
          <textarea v-model="newPet.notes" class="field-textarea" rows="2" placeholder="备注（健康状况、习惯等）"></textarea>
          <button class="save-btn" @click="addPet">保存宠物</button>
        </div>

        <div v-for="(pet, i) in settings.personalInfo.pets" :key="i" class="info-card">
          <div class="info-card-header">
            <span class="info-card-icon">🐾</span>
            <div>
              <strong>{{ pet.name }}</strong>
              <span class="info-card-desc">{{ pet.type }} · {{ pet.breed }} · {{ pet.age }}岁</span>
            </div>
            <button class="icon-btn danger" @click="settings.removePet(i); showSavedToast()">×</button>
          </div>
          <p v-if="pet.notes" class="info-card-notes">{{ pet.notes }}</p>
        </div>
        <p v-if="settings.personalInfo.pets.length === 0 && !showPetForm" class="empty-hint">还没有添加宠物信息</p>
      </section>

      <section class="section">
        <h2 class="section-title">
          家人信息
          <button class="add-btn" @click="showFamilyForm = !showFamilyForm">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            添加家人
          </button>
        </h2>

        <div v-if="showFamilyForm" class="form-card">
          <div class="form-row">
            <input v-model="newFamily.name" class="field-input" placeholder="称呼" />
            <input v-model="newFamily.relation" class="field-input" placeholder="关系（如：妈妈）" />
          </div>
          <div class="form-row">
            <input v-model="newFamily.contactInterval" class="field-input" placeholder="建议联系频率（如：每周一次）" />
          </div>
          <textarea v-model="newFamily.notes" class="field-textarea" rows="2" placeholder="备注"></textarea>
          <button class="save-btn" @click="addFamily">保存家人</button>
        </div>

        <div v-for="(member, i) in settings.personalInfo.family" :key="i" class="info-card">
          <div class="info-card-header">
            <span class="info-card-icon">👨‍👩‍👧‍👦</span>
            <div>
              <strong>{{ member.name }}</strong>
              <span class="info-card-desc">{{ member.relation }}</span>
            </div>
            <button class="icon-btn danger" @click="settings.removeFamilyMember(i); showSavedToast()">×</button>
          </div>
          <p v-if="member.contactInterval" class="info-card-notes">📅 建议联系频率：{{ member.contactInterval }}</p>
          <p v-if="member.notes" class="info-card-notes">{{ member.notes }}</p>
        </div>
        <p v-if="settings.personalInfo.family.length === 0 && !showFamilyForm" class="empty-hint">还没有添加家人信息</p>
      </section>
    </div>

    <!-- 保存提示 -->
    <Transition name="toast">
      <div v-if="savedToast" class="saved-toast">✅ 已自动保存</div>
    </Transition>
  </div>
</template>

<style scoped>
.settings-view {
  max-width: 700px;
  margin: 0 auto;
  padding: 32px 24px 80px;
  height: 100vh;
  overflow-y: auto;
}

.settings-header {
  margin-bottom: 24px;
}

.settings-header h1 {
  font-size: 22px;
  font-weight: 700;
  color: #1a1a1a;
}

.subtitle {
  font-size: 13px;
  color: #888;
  margin-top: 4px;
}

.tabs {
  display: flex;
  gap: 4px;
  background: #f0f0f0;
  padding: 3px;
  border-radius: 8px;
  margin-bottom: 24px;
}

.tab {
  flex: 1;
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: transparent;
  cursor: pointer;
  font-size: 13px;
  color: #666;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.15s;
}

.tab.active {
  background: #fff;
  color: #1a1a1a;
  font-weight: 500;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.section {
  margin-bottom: 32px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field {
  margin-bottom: 16px;
}

.field-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  font-weight: 500;
  color: #555;
  margin-bottom: 6px;
}

.field-value {
  color: #2563eb;
  font-weight: 600;
}

.field-input,
.field-select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  color: #333;
  outline: none;
  transition: border-color 0.15s;
  background: #fff;
}

.field-input:focus,
.field-select:focus {
  border-color: #2563eb;
}

.field-textarea {
  width: 100%;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 13px;
  color: #333;
  outline: none;
  resize: vertical;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  line-height: 1.6;
  transition: border-color 0.15s;
}

.field-textarea:focus {
  border-color: #2563eb;
}

.field-hint {
  font-size: 11px;
  color: #aaa;
  margin-top: 4px;
}

.field-range {
  width: 100%;
  accent-color: #2563eb;
}

.range-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #aaa;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  min-height: 40px;
}

.tag {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  background: #eef0f2;
  border-radius: 14px;
  font-size: 12px;
  color: #555;
}

.tag-remove {
  background: none;
  border: none;
  cursor: pointer;
  color: #999;
  font-size: 14px;
  padding: 0;
  line-height: 1;
}

.tag-remove:hover {
  color: #ef4444;
}

.tag-input {
  border: none;
  outline: none;
  font-size: 12px;
  flex: 1;
  min-width: 100px;
  padding: 4px;
}

.add-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  background: none;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 12px;
  color: #666;
  cursor: pointer;
  transition: all 0.15s;
}

.add-btn:hover {
  border-color: #2563eb;
  color: #2563eb;
}

.form-card {
  background: #f8f9fa;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 12px;
}

.form-row {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.form-row .field-input,
.form-row .field-select {
  flex: 1;
}

.save-btn {
  padding: 8px 20px;
  background: #2563eb;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  margin-top: 8px;
  transition: background 0.15s;
}

.save-btn:hover {
  background: #1d4ed8;
}

.info-card {
  background: #f8f9fa;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 8px;
}

.info-card-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.info-card-icon {
  font-size: 20px;
}

.info-card-header strong {
  font-size: 14px;
  color: #333;
  display: block;
}

.info-card-desc {
  font-size: 12px;
  color: #888;
}

.info-card-notes {
  font-size: 12px;
  color: #666;
  margin-top: 6px;
  padding-left: 30px;
}

.icon-btn.danger {
  margin-left: auto;
  background: none;
  border: none;
  font-size: 18px;
  color: #ccc;
  cursor: pointer;
  padding: 4px;
}

.icon-btn.danger:hover {
  color: #ef4444;
}

.empty-hint {
  font-size: 13px;
  color: #aaa;
  text-align: center;
  padding: 16px;
}

.saved-toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #1a1a1a;
  color: #fff;
  padding: 8px 20px;
  border-radius: 8px;
  font-size: 13px;
  z-index: 100;
}

.toast-enter-active,
.toast-leave-active {
  transition: all 0.3s;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}
</style>
