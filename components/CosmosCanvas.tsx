"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  forceCenter,
  forceCollide,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
} from "d3-force";

import { extractKeywords } from "@/lib/text";
import type { TweetWithViz } from "@/lib/types";
import { TweetCard } from "./TweetCard";

type Node = TweetWithViz & {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rgb: { r: number; g: number; b: number };
  clusterKey: string;
  clusterIndex: number;
};

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace("#", "");
  const value = Number.parseInt(normalized.length === 3 ? normalized.split("").map((c) => c + c).join("") : normalized, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function buildClusters(tweets: TweetWithViz[]) {
  const globalCounts = new Map<string, number>();
  for (const tweet of tweets) {
    for (const token of extractKeywords(tweet.text)) {
      globalCounts.set(token, (globalCounts.get(token) ?? 0) + 1);
    }
  }

  const topGlobal = [...globalCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([keyword]) => keyword);
  const topSet = new Set(topGlobal);

  const clusterKeys: string[] = [];
  const nodeClusterKey = new Map<number, string>();

  for (const tweet of tweets) {
    const tokens = extractKeywords(tweet.text);
    const key = tokens.find((t) => topSet.has(t)) ?? tweet.displayCategorySlug;
    nodeClusterKey.set(tweet.id, key);
    if (!clusterKeys.includes(key)) clusterKeys.push(key);
  }

  return { clusterKeys, nodeClusterKey };
}

export function CosmosCanvas({
  tweets,
  fromIso,
  toIso,
  highlightedKeyword,
}: {
  tweets: TweetWithViz[];
  fromIso: string;
  toIso: string;
  highlightedKeyword: string | null;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const simulationRef = useRef<Simulation<Node, undefined> | null>(null);
  const nodesRef = useRef<Node[]>([]);
  const rafRef = useRef<number | null>(null);

  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  const timeRange = useMemo(() => {
    const from = new Date(fromIso).getTime();
    const to = new Date(toIso).getTime();
    return { from, to, span: Math.max(1, to - from) };
  }, [fromIso, toIso]);

  const keywordLower = (highlightedKeyword ?? "").toLowerCase().trim();

  const clusters = useMemo(() => buildClusters(tweets), [tweets]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const bounds = container.getBoundingClientRect();
      const dpr = Math.max(1, Math.floor(window.devicePixelRatio || 1));
      canvas.width = Math.floor(bounds.width * dpr);
      canvas.height = Math.floor(bounds.height * dpr);
      canvas.style.width = `${bounds.width}px`;
      canvas.style.height = `${bounds.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const sim = simulationRef.current;
      if (sim) {
        sim.force("center", forceCenter(bounds.width / 2, bounds.height / 2));
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const bounds = container.getBoundingClientRect();
    const centerX = bounds.width / 2;
    const centerY = bounds.height / 2;

    const previous = new Map(nodesRef.current.map((n) => [n.id, n]));

    const clusterIndexByKey = new Map<string, number>();
    for (const key of clusters.clusterKeys) {
      clusterIndexByKey.set(key, clusterIndexByKey.size);
    }

    const nextNodes: Node[] = tweets.map((tweet) => {
      const existing = previous.get(tweet.id);
      const clusterKey = clusters.nodeClusterKey.get(tweet.id) ?? tweet.displayCategorySlug;
      const clusterIndex = clusterIndexByKey.get(clusterKey) ?? 0;

      return {
        ...tweet,
        x: existing?.x ?? centerX + (Math.random() - 0.5) * 80,
        y: existing?.y ?? centerY + (Math.random() - 0.5) * 80,
        vx: existing?.vx ?? 0,
        vy: existing?.vy ?? 0,
        rgb: existing?.rgb ?? hexToRgb(tweet.color),
        clusterKey,
        clusterIndex,
      };
    });

    nodesRef.current = nextNodes;

    const clusterCount = Math.max(1, clusters.clusterKeys.length);
    const clusterCenters = new Map<number, { x: number; y: number }>();
    for (let i = 0; i < clusterCount; i += 1) {
      const angle = (i / clusterCount) * Math.PI * 2;
      const radius = Math.min(bounds.width, bounds.height) * 0.18;
      clusterCenters.set(i, {
        x: centerX + Math.cos(angle) * radius,
        y: centerY + Math.sin(angle) * radius,
      });
    }

    simulationRef.current?.stop();
    const simulation = forceSimulation<Node>(nextNodes)
      .alpha(1)
      .alphaDecay(0.04)
      .velocityDecay(0.22)
      .force("charge", forceManyBody<Node>().strength(-18))
      .force("center", forceCenter(centerX, centerY))
      .force(
        "collide",
        forceCollide<Node>()
          .radius((d) => d.radius + 2)
          .iterations(2),
      )
      .force(
        "x",
        forceX<Node>()
          .x((d) => clusterCenters.get(d.clusterIndex)?.x ?? centerX)
          .strength(0.07),
      )
      .force(
        "y",
        forceY<Node>()
          .y((d) => clusterCenters.get(d.clusterIndex)?.y ?? centerY)
          .strength(0.07),
      );

    simulation.stop();
    simulationRef.current = simulation;

    return () => {
      simulation.stop();
    };
  }, [tweets, clusters]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const frame = () => {
      const bounds = container.getBoundingClientRect();
      const width = bounds.width;
      const height = bounds.height;
      const nodes = nodesRef.current;
      const sim = simulationRef.current;

      if (sim) {
        // manual ticking keeps simulation in sync with rAF and prevents hidden timers
        sim.tick(1);
      }

      ctx.clearRect(0, 0, width, height);

      const hovered = hoveredId ? nodes.find((n) => n.id === hoveredId) : null;
      const selected = selectedId ? nodes.find((n) => n.id === selectedId) : null;

      for (const node of nodes) {
        const createdAt = new Date(node.createdAt).getTime();
        const recencyT = clamp((createdAt - timeRange.from) / timeRange.span, 0, 1);
        let alpha = 0.25 + recencyT * 0.75;

        if (keywordLower) {
          alpha *= node.text.toLowerCase().includes(keywordLower) ? 1 : 0.2;
        }

        const isHovered = hovered?.id === node.id;
        const isSelected = selected?.id === node.id;

        const radius = isHovered ? node.radius * 1.08 : node.radius;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.shadowColor = `rgba(${node.rgb.r},${node.rgb.g},${node.rgb.b},${isSelected ? 0.7 : 0.35})`;
        ctx.shadowBlur = isHovered || isSelected ? 18 : 12;

        const gradient = ctx.createRadialGradient(node.x, node.y, radius * 0.1, node.x, node.y, radius);
        gradient.addColorStop(0, `rgba(${node.rgb.r},${node.rgb.g},${node.rgb.b},0.95)`);
        gradient.addColorStop(1, `rgba(${node.rgb.r},${node.rgb.g},${node.rgb.b},0.18)`);
        ctx.fillStyle = gradient;

        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = `rgba(255,255,255,${isHovered ? 0.35 : 0.18})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [hoveredId, selectedId, timeRange, keywordLower]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let pending = false;
    const onMove = (event: PointerEvent) => {
      if (pending) return;
      pending = true;

      window.requestAnimationFrame(() => {
        pending = false;
        const bounds = container.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;
        setCursor({ x, y });

        const nodes = nodesRef.current;
        let best: { id: number; dist2: number } | null = null;
        for (const node of nodes) {
          const dx = x - node.x;
          const dy = y - node.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 <= node.radius * node.radius) {
            if (!best || dist2 < best.dist2) best = { id: node.id, dist2 };
          }
        }

        setHoveredId(best?.id ?? null);
      });
    };

    const onLeave = () => {
      setCursor(null);
      setHoveredId(null);
    };

    const onClick = (event: MouseEvent) => {
      event.preventDefault();
      if (hoveredId) {
        setSelectedId(hoveredId);
      } else {
        setSelectedId(null);
      }
    };

    container.addEventListener("pointermove", onMove, { passive: true });
    container.addEventListener("pointerleave", onLeave, { passive: true });
    container.addEventListener("click", onClick);

    return () => {
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
      container.removeEventListener("click", onClick);
    };
  }, [hoveredId]);

  const hoveredTweet = hoveredId ? tweets.find((t) => t.id === hoveredId) ?? null : null;
  const selectedTweet = selectedId ? tweets.find((t) => t.id === selectedId) ?? null : null;

  const activeTweet = selectedTweet ?? hoveredTweet;
  const pinned = Boolean(selectedTweet);

  const cardPos = useMemo(() => {
    if (!cursor || !containerRef.current) return null;
    const bounds = containerRef.current.getBoundingClientRect();
    const rawX = cursor.x + 16;
    const rawY = cursor.y + 16;

    const x = clamp(rawX, 12, bounds.width - 380);
    const y = clamp(rawY, 12, bounds.height - 220);
    return { x, y };
  }, [cursor]);

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {activeTweet && cardPos ? (
        <TweetCard
          tweet={activeTweet}
          x={cardPos.x}
          y={cardPos.y}
          pinned={pinned}
          onClose={pinned ? () => setSelectedId(null) : undefined}
        />
      ) : null}

      <div className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/30 px-3 py-1 text-xs text-white/70 backdrop-blur">
        {tweets.length} bubbles
        {keywordLower ? <span className="ml-2 text-white/50">highlight: #{keywordLower}</span> : null}
      </div>
    </div>
  );
}

