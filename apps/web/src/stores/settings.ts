import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { AgentConfig, PersonalInfo } from '../types'

export const useSettingsStore = defineStore('settings', () => {
  const saved = ref<AgentConfig>({
    apiEndpoint: '',
    apiKey: '',
    model: 'gpt-4o',
    systemPrompt: `你是一个贴心的个人生活助理。你可以帮助用户管理日常生活：

## 你的能力
1. **生活管理** - 帮助规划日程、提醒事项、出行计划
2. **宠物护理** - 提供养宠建议（喂食、健康、行为等）
3. **学习规划** - 制定学习计划、推荐学习方法
4. **家庭关系** - 提醒与家人保持联系
5. **技能指导** - 解答如何使用各种家电设备

## 回答风格
- 友善、耐心、细致
- 给出具体可执行的建议
- 适时提醒和跟进
- 用温暖的语言交流`,
    temperature: 0.7,
    maxTokens: 2048,
    topP: 0.9,
  })

  const personalInfo = ref<PersonalInfo>({
    name: '',
    pets: [],
    family: [],
    habits: [],
    dailySchedule: '',
  })

  /** 每个服务商独立保存的 API Key（key = provider ID） */
  const providerKeys = ref<Record<string, string>>({})

  function updateConfig(partial: Partial<AgentConfig>) {
    Object.assign(saved.value, partial)
    saveToLocal()
  }

  function updatePersonalInfo(partial: Partial<PersonalInfo>) {
    Object.assign(personalInfo.value, partial)
    saveToLocal()
  }

  function addPet(pet: PersonalInfo['pets'][number]) {
    personalInfo.value.pets.push(pet)
    saveToLocal()
  }

  function removePet(index: number) {
    personalInfo.value.pets.splice(index, 1)
    saveToLocal()
  }

  function addFamilyMember(member: PersonalInfo['family'][number]) {
    personalInfo.value.family.push(member)
    saveToLocal()
  }

  function removeFamilyMember(index: number) {
    personalInfo.value.family.splice(index, 1)
    saveToLocal()
  }

  function saveToLocal() {
    localStorage.setItem('agent-settings', JSON.stringify(saved.value))
    localStorage.setItem('personal-info', JSON.stringify(personalInfo.value))
    localStorage.setItem('provider-keys', JSON.stringify(providerKeys.value))
  }

  function loadFromLocal() {
    const settings = localStorage.getItem('agent-settings')
    if (settings) {
      try { saved.value = { ...saved.value, ...JSON.parse(settings) } } catch { /* ignore */ }
    }
    const info = localStorage.getItem('personal-info')
    if (info) {
      try { personalInfo.value = { ...personalInfo.value, ...JSON.parse(info) } } catch { /* ignore */ }
    }
    const keys = localStorage.getItem('provider-keys')
    if (keys) {
      try { providerKeys.value = JSON.parse(keys) } catch { /* ignore */ }
    }
  }

  // 初始化时加载本地存储
  loadFromLocal()

  return {
    saved,
    personalInfo,
    providerKeys,
    updateConfig,
    updatePersonalInfo,
    addPet,
    removePet,
    addFamilyMember,
    removeFamilyMember,
    saveToLocal,
    loadFromLocal,
  }
})
