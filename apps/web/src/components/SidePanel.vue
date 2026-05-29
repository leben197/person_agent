<!--
  左侧快捷指令侧边栏
  - 快捷指令列表
  - 点击切换自动填充到输入框
-->
<script setup lang="ts">
export interface Command {
  icon: string
  label: string
  prompt: string
}

defineProps<{
  commands: Command[]
  activeIndex?: number
}>()

const emit = defineEmits<{
  select: [command: Command]
}>()
</script>

<template>
  <aside
    class="w-60 bg-bg-sidebar border-r border-border-light flex flex-col shrink-0"
  >
    <!-- 标题 -->
    <div class="px-5 pt-5 pb-2">
      <h2 class="text-xs font-semibold text-text-tertiary tracking-wider">
        <i class="fa-regular fa-lightbulb mr-1.5"></i>
        试试这些
      </h2>
    </div>

    <!-- 指令列表 -->
    <nav class="flex-1 overflow-y-auto px-3 pb-4 space-y-0.5">
      <button
        v-for="(cmd, index) in commands"
        :key="index"
        class="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left
               transition-all duration-200 group cursor-pointer border-none outline-none"
        :class="[
          index === activeIndex
            ? 'bg-primary-lighter text-primary'
            : 'text-text-tertiary hover:bg-gray-100 hover:text-text-secondary'
        ]"
        @click="emit('select', cmd)"
      >
        <!-- 图标 -->
        <span
          class="w-7 h-7 rounded-lg flex items-center justify-center text-sm shrink-0
                 transition-colors duration-200"
          :class="[
            index === activeIndex
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-text-disabled group-hover:bg-gray-200'
          ]"
        >
          <i :class="cmd.icon"></i>
        </span>
        <!-- 标题 -->
        <span class="truncate">{{ cmd.label }}</span>
      </button>
    </nav>

    <!-- 底部提示 -->
    <div class="px-5 py-3 border-t border-border-light">
      <p class="text-xs text-text-disabled leading-relaxed">
        <i class="fa-regular fa-message mr-1"></i>
        点击填充到输入框，按 Enter 发送
      </p>
    </div>
  </aside>
</template>
