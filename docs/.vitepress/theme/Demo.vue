<script setup>
import { ref } from 'vue'
import { NativeSheet } from '@nativesheet/vue'

const props = defineProps({ kind: { type: String, default: 'budget' } })
const last = ref('Edit a cell, then press Ctrl+Z.')

const presets = {
  budget: {
    columns: [
      { title: 'Item', width: 140 },
      { title: 'Qty', type: 'numeric' },
      { title: 'Price', type: 'numeric', format: { style: 'currency', currency: 'USD' } },
      { title: 'Total', type: 'numeric', format: { style: 'currency', currency: 'USD' }, readOnly: true },
      { title: 'Paid', type: 'checkbox' },
      { title: 'Category', type: 'dropdown', source: ['Hardware', 'Software', 'Services'] },
    ],
    data: [
      ['Laptop', 2, 1299, '=B1*C1', true, 'Hardware'],
      ['License', 5, 199, '=B2*C2', false, 'Software'],
      ['Support', 1, 950, '=B3*C3', false, 'Services'],
      ['Grand total', '', '', '=SUM(D1:D3)', '', ''],
    ],
  },
  big: {
    columns: [{ title: 'ID', type: 'numeric' }, { title: 'Name' }, { title: 'Value', type: 'numeric' }, { title: '=C*2', type: 'numeric' }],
    data: Array.from({ length: 100000 }, (_, i) => [i + 1, 'Row ' + (i + 1), (i * 7919) % 1000, `=C${i + 1}*2`]),
    height: 320,
  },
}
const cfg = presets[props.kind]
const onChange = (changes) => (last.value = changes.map((c) => `R${c.row + 1}C${c.col + 1}: ${c.old ?? ''} -> ${c.value ?? ''}`).join(', '))
</script>

<template>
  <ClientOnly>
    <NativeSheet :data="cfg.data" :columns="cfg.columns" :height="cfg.height ?? 'auto'" @change="onChange" />
    <p style="font-size: 13px; opacity: 0.7">{{ last }}</p>
  </ClientOnly>
</template>
