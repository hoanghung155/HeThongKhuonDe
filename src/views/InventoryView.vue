<template>
  <div class="fade-in">
    <!-- Filter Bar -->
    <div style="background:#fff; border-radius:8px; padding:14px 16px; margin-bottom:12px;
                border:1px solid #E8F0F8; box-shadow:0 1px 4px rgba(0,0,0,.06);">
      <el-row :gutter="12" align="middle">
        <el-col :span="4">
          <el-select v-model="filter.toolType" clearable placeholder="Tool Type" @change="fetchInventory">
            <el-option v-for="o in masterStore.toolTypeOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-col>
        <el-col :span="4">
          <el-select v-model="filter.locationCode" clearable placeholder="Location" @change="fetchInventory">
            <el-option v-for="o in masterStore.locationOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-col>
        <el-col :span="3">
          <el-button type="primary" @click="fetchInventory" :loading="loading">
            <el-icon><Search /></el-icon>&nbsp;Query
          </el-button>
        </el-col>
        <el-col :span="13" style="text-align:right; font-weight:600; color:#909399;">
          📊 Tồn Kho / Inventory Snapshot &nbsp;|&nbsp;
          <span style="color:#67C23A;">Total: {{ totalItems }}</span> items
        </el-col>
      </el-row>
    </div>

    <!-- Stats Cards -->
    <el-row :gutter="12" style="margin-bottom:12px;">
      <el-col :span="6" v-for="card in summaryCards" :key="card.label">
        <div style="background:#fff; border-radius:8px; padding:14px 18px;
                    border:1px solid #E8F0F8; box-shadow:0 1px 4px rgba(0,0,0,.06);">
          <div style="font-size:13px; color:#909399; margin-bottom:4px;">{{ card.label }}</div>
          <div :style="`font-size:26px; font-weight:700; color:${card.color};`">{{ card.value }}</div>
        </div>
      </el-col>
    </el-row>

    <!-- Inventory Table -->
    <div style="background:#fff; border-radius:8px; overflow:hidden;
                border:1px solid #E8F0F8; box-shadow:0 1px 4px rgba(0,0,0,.06);">
      <vxe-table
        :data="inventoryData"
        border stripe highlight-hover-row resizable show-overflow
        :loading="loading"
        height="calc(100vh - 310px)"
        size="small"
        :row-config="{ height: 44 }"
        :header-cell-style="() => ({ background: '#F5F7FA', fontWeight: '700', fontSize: '13px' })"
      >
        <vxe-column type="seq"        title="#"         width="52" />
        <vxe-column field="ToolCode"  title="Tool Code" min-width="140">
          <template #default="{ row }">
            <span style="font-weight:600; color:#1a1a2e;">{{ row.ToolCode }}</span>
          </template>
        </vxe-column>
        <vxe-column field="ToolType"  title="Type"      min-width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="typeTagColor(row.ToolType)">{{ row.ToolType }}</el-tag>
          </template>
        </vxe-column>
        <vxe-column field="PartName"  title="Part Name" min-width="130" />
        <vxe-column field="Size"      title="Size"      width="72" align="center">
          <template #default="{ row }">
            <el-tag type="info" size="small">{{ row.Size }}</el-tag>
          </template>
        </vxe-column>
        <vxe-column field="CurrentQty" title="Stock" width="80" align="right">
          <template #default="{ row }">
            <span :style="`font-weight:700; color:${row.CurrentQty === 0 ? '#F56C6C' : '#67C23A'};`">
              {{ row.CurrentQty }}
            </span>
          </template>
        </vxe-column>
        <vxe-column field="MaxQty"    title="Max"   width="72" align="right" />
        <vxe-column field="StockPct"  title="Fill %" width="100" align="center">
          <template #default="{ row }">
            <el-progress
              :percentage="Math.min(Number(row.StockPct) || 0, 100)"
              :color="progressColor(row.StockPct)"
              :stroke-width="10"
              :show-text="false"
              style="width:70px; display:inline-block;"
            />
            <span style="font-size:11px; margin-left:4px;">{{ row.StockPct }}%</span>
          </template>
        </vxe-column>
        <vxe-column field="LocationCode" title="Location" width="100" />
        <vxe-column field="Zone"      title="Zone"   width="80" />
        <vxe-column field="UpdatedAt" title="Updated" min-width="150">
          <template #default="{ row }">
            <span style="font-size:12px; color:#909399;">{{ formatTime(row.UpdatedAt) }}</span>
          </template>
        </vxe-column>
      </vxe-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useMasterStore } from '../stores/master'
import { getInventory } from '../api/toolApi'

const masterStore = useMasterStore()
const loading = ref(false)
const inventoryData = ref<any[]>([])
const filter = reactive({ toolType: '', locationCode: '' })

const totalItems = computed(() => inventoryData.value.length)

const summaryCards = computed(() => {
  const data = inventoryData.value
  const totalQty   = data.reduce((s, r) => s + (r.CurrentQty || 0), 0)
  const zeroStock  = data.filter(r => r.CurrentQty === 0).length
  const lowStock   = data.filter(r => r.CurrentQty > 0 && (r.CurrentQty / r.MaxQty) < 0.2).length
  const fullStock  = data.filter(r => r.CurrentQty >= r.MaxQty).length
  return [
    { label: 'Total Stock Units', value: totalQty,  color: '#5B8DB8' },
    { label: 'SKU Count',         value: data.length, color: '#D4A574' },
    { label: 'Zero Stock SKUs',   value: zeroStock, color: '#F56C6C' },
    { label: 'Low Stock (<20%)',  value: lowStock,  color: '#E6A23C' },
  ]
})

function typeTagColor(type: string): '' | 'success' | 'warning' | 'danger' | 'info' {
  if (type?.includes('楦头')) return 'success'
  if (type?.includes('斩刀')) return 'warning'
  if (type?.includes('热压')) return 'danger'
  return 'info'
}

function progressColor(pct: number | string): string {
  const v = Number(pct) || 0
  if (v >= 80) return '#67C23A'
  if (v >= 40) return '#E6A23C'
  return '#F56C6C'
}

function formatTime(ts: string): string {
  if (!ts) return '-'
  return new Date(ts).toLocaleString('zh-CN', { hour12: false })
}

async function fetchInventory() {
  loading.value = true
  try {
    const res = await getInventory(filter.toolType || undefined, filter.locationCode || undefined)
    inventoryData.value = res.data.data
    if (inventoryData.value.length === 0) ElMessage.info('No inventory data found.')
  } catch {
    inventoryData.value = []
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await masterStore.fetchMaster()
  await fetchInventory()
})
</script>
