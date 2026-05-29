<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '../api'

const message = ref('')
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await api.getHello()
    message.value = res.data
  } catch (e) {
    message.value = '无法连接到后端服务'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="home">
    <section class="hero">
      <h1>Person Agent</h1>
      <p class="subtitle">全栈应用开发平台</p>
      <div class="status-card">
        <span class="status-dot" :class="{ connected: !loading && message }"></span>
        <span v-if="loading">正在连接后端服务...</span>
        <span v-else>{{ message }}</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  justify-content: center;
  padding-top: 80px;
}

.hero {
  text-align: center;
}

.hero h1 {
  font-size: 2.5rem;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 8px;
}

.subtitle {
  font-size: 1.1rem;
  color: #999;
  margin-bottom: 32px;
}

.status-card {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  font-size: 0.95rem;
  color: #666;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f56c6c;
}

.status-dot.connected {
  background: #67c23a;
}
</style>
