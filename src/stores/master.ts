import { defineStore } from 'pinia'
import { getMaster } from '../api/toolApi'

interface ToolOption {
  ToolID: number
  ToolCode: string
  ToolType: string
  PartName: string
  Brand: string
  Spec: string
}

interface LocationOption {
  LocationID: number
  LocationCode: string
  Zone: string
  Description: string
}

interface LineOption {
  LineID: number
  LineCode: string
  LineName: string
}

interface MasterState {
  toolTypes: string[]
  tools: ToolOption[]
  locations: LocationOption[]
  lines: LineOption[]
  loaded: boolean
}

export const useMasterStore = defineStore('master', {
  state: (): MasterState => ({
    toolTypes: [],
    tools: [],
    locations: [],
    lines: [],
    loaded: false,
  }),

  getters: {
    toolTypeOptions: (state) => state.toolTypes.map((t) => ({ label: t, value: t })),
    locationOptions: (state) =>
      state.locations.map((l) => ({ label: `${l.LocationCode} (${l.Zone})`, value: l.LocationCode })),
    lineOptions: (state) =>
      state.lines.map((l) => ({ label: `${l.LineName}`, value: l.LineCode })),
    toolsByType: (state) => (type: string) =>
      state.tools.filter((t) => t.ToolType === type),
  },

  actions: {
    async fetchMaster() {
      if (this.loaded) return
      try {
        const res = await getMaster()
        const { toolTypes, tools, locations, lines } = res.data.data
        this.toolTypes = toolTypes.map((t: any) => t.TypeName)
        this.tools = tools
        this.locations = locations
        this.lines = lines
        this.loaded = true
      } catch (e) {
        console.error('[MasterStore] fetchMaster failed', e)
      }
    },
  },
})

// Operator store (session state)
export const useSessionStore = defineStore('session', {
  state: () => ({
    operator: 'Admin',
  }),
  actions: {
    setOperator(name: string) {
      this.operator = name
    },
  },
})
