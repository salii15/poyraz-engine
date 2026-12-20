import { useState, createContext, useContext } from 'react'
import {
  ReactFlow,
  Handle,
  Position,
  Background,
  Controls,
  ReactFlowProvider,
  useReactFlow,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
  type NodeProps,
  type Node,
  type Edge,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Check, GitFork, Workflow, Trash2, Zap, Plus, X, Play, Diamond } from 'lucide-react'
import {
  condition,
  args,
  events,
  terminal,
  issue,
  blocks,
  block,
  template,
  type Graph,
  type Block,
  type Op,
} from '@platform/runtime/graph'
import type { Entity } from '@platform/runtime/format'
import './graph.css'

const category = (op: Op) => (events.includes(op) ? 'event' : condition(op) ? 'test' : 'action')
import { clickPresets, clickGraph, itemNames, type Item } from '@platform/runtime/widgets'
const presets = {
  gift: 'Collect Crystal',
  gate: 'Score Gate',
  clock: 'Timed Reward',
  speed: 'Speed Boost',
  hurt: 'Trap',
  hello: 'Welcome',
  tunnel: 'Tunnel Notice',
  current: 'Water Alert',
  asphalt: 'Auto-Run on Road',
}
const colors = { event: '#ff869b', test: '#f5c968', action: '#88afff' }
type FlowNode = Node<Block, 'block'>
const clipNames = createContext<string[]>([])
const edit = createContext<(id: string, change?: Partial<Block>) => void>(() => {})
function Card({ data: b, selected }: NodeProps<FlowNode>) {
  const clips = useContext(clipNames)
  const patch = useContext(edit)
  const Icon = events.includes(b.op) ? Zap : condition(b.op) ? GitFork : Play
  const amount = args[b.op]
  return (
    <article className={'block ' + category(b.op) + (selected ? ' marked' : '')}>
      <header>
        <Icon />
        {blocks[b.op]}
        <button className="nodrag" title="Delete node" onClick={() => patch(b.id)}>
          <X />
        </button>
      </header>
      <div className="ports">
        {!events.includes(b.op) && (
          <>
            <Handle type="target" position={Position.Left} />
            <small>In</small>
          </>
        )}
        {!terminal.includes(b.op) && (
          <>
            <small>{condition(b.op) ? 'Yes' : 'Out'}</small>
            <Handle id="next" type="source" position={Position.Right} />
          </>
        )}
      </div>
      {condition(b.op) && (
        <div className="ports no">
          <small>No</small>
          <Handle id="else" type="source" position={Position.Right} />
        </div>
      )}
      {b.op === 'playClip' && (
        <select
          style={{ width: '100%' }}
          className="nodrag"
          aria-label="Animation clip"
          value={b.clip ?? 0}
          onChange={(ev) => patch(b.id, { clip: Number(ev.target.value) })}
        >
          {!clips.length && <option value={b.clip ?? 0}>Clip {(b.clip ?? 0) + 1}</option>}
          {clips.map((c, i) => (
            <option key={i} value={i}>
              {c}
            </option>
          ))}
        </select>
      )}
      {amount && (
        <label>
          {amount}
          <input
            className="nodrag"
            type="number"
            min={1}
            max={999}
            aria-label={amount}
            value={b.amount}
            onChange={(e) => patch(b.id, { amount: Math.trunc(Number(e.target.value)) })}
          />
        </label>
      )}
      {(b.op === 'hasItem' || b.op === 'giveItem' || b.op === 'takeItem') && (
        <select
          className="nodrag"
          aria-label="Item type"
          value={b.item ?? 'gem'}
          onChange={(ev) => patch(b.id, { item: ev.target.value as Item })}
        >
          {Object.entries(itemNames).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      )}
      {b.op === 'message' && (
        <input
          className="nodrag"
          aria-label="Message"
          maxLength={96}
          value={b.text}
          onChange={(e) => patch(b.id, { text: e.target.value })}
        />
      )}
    </article>
  )
}
const types = { block: Card }
function toFlow(g: Graph) {
  const nodes: FlowNode[] = g.nodes.map((b) => ({
    id: b.id,
    data: b,
    type: 'block',
    position: { x: b.x, y: b.y },
  }))
  const edges: Edge[] = g.edges.map((e) => ({
    id: e.from + e.port,
    source: e.from,
    sourceHandle: e.port,
    target: e.to,
  }))
  return { nodes, edges }
}
function toGraph(nodes: FlowNode[], edges: Edge[]): Graph {
  return {
    nodes: nodes.map((n) => ({
      ...n.data,
      x: Math.round(n.position.x),
      y: Math.round(n.position.y),
    })),
    edges: edges.map((e) => ({
      from: e.source,
      to: e.target,
      port: e.sourceHandle === 'else' ? 'else' : 'next',
    })),
  }
}
type Props = {
  widget?: boolean
  active?: boolean
  stored?: boolean
  clips: string[]
  entity: Entity
  goal: number
  apply: (g?: Graph) => void
  close: () => void
}
function Canvas({ widget, active = true, stored, clips, entity: e, goal, apply, close }: Props) {
  const flow = useReactFlow()
  const [state, set] = useState(() =>
    toFlow(
      e.graph ??
        (widget
          ? clickGraph('ping')
          : template(
              e.rule === 'finish'
                ? 'gate'
                : e.rule === 'collect'
                  ? 'gift'
                  : e.rule === 'speed'
                    ? 'speed'
                    : e.rule === 'hurt'
                      ? 'hurt'
                      : 'hello',
              e.rule === 'finish' ? goal : e.points,
            )),
    ),
  )
  const { nodes, edges } = state
  const [notice, warn] = useState('')
  const g = toGraph(nodes, edges)
  const problem =
    issue(g) ||
    (!stored && g.nodes.some((b) => b.op === 'playClip' && !clips[b.clip ?? 0])
      ? 'Select a valid animation clip.'
      : '') ||
    (!stored &&
    g.nodes.some((b) => b.op === 'impulse') &&
    e.kind !== 'hero' &&
    e.body?.mode !== 'dynamic'
      ? 'Select a dynamic body before using upward impulse.'
      : '')
  function patch(id: string, change?: Partial<Block>) {
    set((s) =>
      change
        ? {
            ...s,
            nodes: s.nodes.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...change } } : n)),
          }
        : {
            nodes: s.nodes.filter((n) => n.id !== id),
            edges: s.edges.filter((a) => a.source !== id && a.target !== id),
          },
    )
  }
  function add(op: Op) {
    if (nodes.length >= 48) return
    const box = document
      .querySelector('.editor-page[data-focused=true] .graph-area')!
      .getBoundingClientRect()
    const point = flow.screenToFlowPosition({
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
    })
    const b = block(op, point.x - 100, point.y + 70, op === 'jump' ? 8 : op === 'impulse' ? 6 : 1)
    // Use free space around the visible center instead of hiding existing pins.
    for (let i = 0; i < 50; i++) {
      const x = point.x - 100 + [0, 260, -260][i % 3]!
      const y =
        point.y + 70 + (Math.floor(i / 3) % 2 === 0 ? 1 : -1) * Math.floor((i + 3) / 6) * 182
      if (
        !nodes.some((n) => Math.abs(n.position.x - x) < 224 && Math.abs(n.position.y - y) < 164)
      ) {
        b.x = x
        b.y = y
        break
      }
    }
    set({ ...state, nodes: nodes.concat(toFlow({ nodes: [b], edges: [] }).nodes) })
  }
  function load(name: string) {
    if (!name) return
    set(
      toFlow(
        name === 'blank'
          ? { nodes: [], edges: [] }
          : widget
            ? clickGraph(name)
            : template(name, name === 'gate' ? goal : e.points),
      ),
    )
    warn('')
    setTimeout(() => void flow.fitView({ padding: 0.15, maxZoom: 1.1 }), 75)
  }
  return (
    <div className="graph-dialog" role="dialog" aria-label="Event graph">
      <div className="graph-head">
        <Workflow />
        <h2>Event Graph</h2>
        <span>{e.name}</span>
        <select aria-label="Graph template" value="" onChange={(ev) => load(ev.target.value)}>
          <option value="">Choose template</option>
          {Object.entries(widget ? clickPresets : presets)
            .filter(
              ([id]) =>
                widget ||
                e.kind !== 'hero' ||
                ['clock', 'hello', 'tunnel', 'current', 'asphalt'].includes(id),
            )
            .map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          <option value="blank">Clear</option>
        </select>
        {e.graph && !stored && (
          <button title="Revert to simple rule" onClick={() => apply()}>
            <Trash2 />
            {widget ? 'Remove link' : 'Simple rule'}
          </button>
        )}
        <button className="primary" onClick={() => apply(g)} disabled={!!problem}>
          <Check />
          Apply
        </button>
        <button aria-label="Close graph" onClick={close}>
          <X />
        </button>
      </div>
      <div className="palette">
        {(['event', 'test', 'action'] as const).map((c) => (
          <div key={c}>
            <h3 style={{ color: colors[c] }}>
              <Diamond />
              {{ event: 'Events', test: 'Conditions', action: 'Actions' }[c]}
            </h3>
            {(Object.keys(blocks) as Op[])
              .filter(
                (op) =>
                  category(op) === c &&
                  (widget ? !events.includes(op) || op === 'press' : op !== 'press') &&
                  (clips.length > 0 || !['playClip', 'resumeMotion'].includes(op)) &&
                  !(e.kind === 'hero' && ['enter', 'exit', 'remove'].includes(op)),
              )
              .map((op) => (
                <button key={op} onClick={() => add(op)}>
                  <Plus />
                  {blocks[op]}
                </button>
              ))}
          </div>
        ))}
      </div>
      <div className="graph-area">
        <edit.Provider value={patch}>
          <ReactFlow<FlowNode, Edge>
            nodes={nodes}
            edges={edges}
            nodeTypes={types}
            colorMode="dark"
            fitView
            fitViewOptions={{ maxZoom: 1.1, padding: 0.14 }}
            minZoom={0.18}
            maxZoom={2}
            snapToGrid
            snapGrid={[10, 10]}
            onNodesChange={(changes) =>
              set((s) => ({ ...s, nodes: applyNodeChanges(changes, s.nodes) }))
            }
            onEdgesChange={(changes) =>
              set((s) => ({ ...s, edges: applyEdgeChanges(changes, s.edges) }))
            }
            onConnect={(c) => {
              const next = [
                ...edges.filter((a) => a.source !== c.source || a.sourceHandle !== c.sourceHandle),
                { ...c, id: c.source + c.sourceHandle },
              ]
              const error = issue(toGraph(nodes, next), false)
              warn(error)
              if (!error) set({ ...state, edges: next })
            }}
            onEdgeDoubleClick={(_, edge) =>
              set({ ...state, edges: edges.filter((a) => a.id !== edge.id) })
            }
            onNodeDragStart={() => warn('')}
            onPaneClick={() => warn('')}
            defaultEdgeOptions={{
              style: { stroke: '#b899ff', strokeWidth: 2.7 },
              markerEnd: { type: MarkerType.ArrowClosed, color: '#b899ff' },
            }}
            deleteKeyCode={active ? ['Backspace', 'Delete'] : null}
          >
            <Controls showInteractive={false} />
            <Background color="#48485b" gap={20} size={1.3} />
          </ReactFlow>
        </edit.Provider>
      </div>
      <footer>
        <b className={problem || notice ? 'warn' : ''}>{notice || problem || '✓ Graph is valid'}</b>
        <span>Drag output to input · Double-click a connection to delete</span>
      </footer>
    </div>
  )
}
export function GraphEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <clipNames.Provider value={props.clips}>
        <Canvas {...props} />
      </clipNames.Provider>
    </ReactFlowProvider>
  )
}
