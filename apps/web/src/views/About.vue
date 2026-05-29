<script setup lang="ts">
</script>

<template>
  <div class="about">
    <h1>关于项目</h1>
    <p>这是一个基于 Turborepo 的全栈项目。</p>
    <ul>
      <li><strong>前端：</strong>Vue 3 + Vite + TypeScript</li>
      <li><strong>后端：</strong>NestJS + TypeScript</li>
      <li><strong>包管理：</strong>Turborepo Monorepo</li>
    </ul>
  </div>
</template>

<style scoped>
.about {
  max-width: 640px;
  margin: 0 auto;
  padding-top: 60px;
}

.about h1 {
  font-size: 1.8rem;
  margin-bottom: 16px;
}

.about p {
  color: #666;
  margin-bottom: 24px;
  line-height: 1.6;
}

.about ul {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.about li {
  padding: 12px 16px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  color: #444;
}

.about li strong {
  color: #409eff;
}
</style>
