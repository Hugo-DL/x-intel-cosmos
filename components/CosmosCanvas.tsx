"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { forceCenter, forceCollide, forceManyBody, forceSimulation, forceX, forceY } from "d3-force";

import { assignClusters } from "@/lib/clustering";
import type { ApiResponse, TweetCategory, TweetWithScore } from "@/lib/types";
import TweetCard from "./TweetCard";

const CATEGORY_COLORS: Record<string, string> = {
  DeFi: "#3b82f6",
  AI: "#a855f7",
  Crypto: "#eab308",
  "Prediction Markets": "#22c55e",
  Macro: "#ef4444",
};

type BubbleNode = TweetWithScore & {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  opacity: number;
  clusterIndex: number;
  addedAtMs: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function computeRecencyOpacity(tweet: TweetWithScore, from: string, to: string) {
  const fromMs = new Date(`${from}T00:00:00.000Z`).getTime();
  const toMs = new Date(`${to}T23:59:59.999Z`).getTime();
  const tweetMs = new Date(tweet.created_at).getTime();
  const t = (tweetMs - fromMs) / Math.max(1, toMs - fromMs);
  return clamp(0.25 + t * 0.75, 0.15, 1);
}

function drawGlowBubble(ctx: CanvasRenderingContext2D, node: BubbleNode, color: string, highlight: boolean) {
  const radius = node.bubble_radius;

  const withAlpha = (hexOrRgba: string, alphaByte: number) => {
    if (hexOrRgba.startsWith("#")) {
      return `${hexOrRgba}${alphaByte.toString(16).padStart(2, "0")}`;
    }
    return hexOrRgba;
  };

  const outer = radius * (highlight ? 2.2 : 2.0);
  const gradient = ctx.createRadialGradient(node.x, node.y, radius * 0.2, node.x, node.y, outer);
  gradient.addColorStop(0, `rgba(255,255,255,${0.12 * node.opacity})`);
  gradient.addColorStop(0.3, withAlpha(color, Math.round(90 * node.opacity)));
  gradient.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(node.x, node.y, outer, 0, Math.PI * 2);
  ctx.fill();

  const fillGradient = ctx.createRadialGradient(node.x - radius * 0.3, node.y - radius * 0.3, radius * 0.2, node.x, node.y, radius);
  fillGradient.addColorStop(0, `rgba(255,255,255,${0.25 * node.opacity})`);
  fillGradient.addColorStop(1, withAlpha(color, Math.round(230 * node.opacity)));
  ctx.fillStyle = fillGradient;
  ctx.beginPath();
  ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export default function CosmosCanvas(props: {
  from: string;
  to: string;
  categories: TweetCategory[];
  highlightKeyword: string | null;
  onTrending?: (keyword: string | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simulationRef = useRef<ReturnType<typeof forceSimulation<BubbleNode>> | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nodes, setNodes] = useState<BubbleNode[]>([]);
  const nodesRef = useRef<BubbleNode[]>([]);
  const [hoveredTweetId, setHoveredTweetId] = useState<number | null>(null);
  const [selectedTweetId, setSelectedTweetId] = useState<number | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number }>({ x: 12, y: 12 });

  const categoriesKey = useMemo(() => props.categories.slice().sort().join(","), [props.categories]);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const url = new URL("/api/tweets", window.location.origin);
    url.searchParams.set("from", props.from);
    url.searchParams.set("to", props.to);
    url.searchParams.set("limit", "700");
    if (props.categories.length > 0) url.searchParams.set("categories", props.categories.join(","));

    fetch(url)
      .then((r) => r.json() as Promise<ApiResponse>)
      .then((data) => {
        if (cancelled) return;
        const tweets = Array.isArray(data?.tweets) ? data.tweets : [];
        const { assignments, clusterKeys } = assignClusters(tweets);

        const nowMs = Date.now();
        const width = containerRef.current?.clientWidth ?? 1000;
        const height = containerRef.current?.clientHeight ?? 600;

        const nextNodes: BubbleNode[] = tweets.map((tweet) => {
          const assignment = assignments.get(tweet.id);
          const angle = ((assignment?.clusterIndex ?? 0) / Math.max(1, clusterKeys.length)) * Math.PI * 2;
          const spread = Math.min(width, height) * 0.25;
          const initialX = width / 2 + Math.cos(angle) * spread + (Math.random() - 0.5) * 40;
          const initialY = height / 2 + Math.sin(angle) * spread + (Math.random() - 0.5) * 40;

          return {
            ...tweet,
            x: initialX,
            y: initialY,
            opacity: computeRecencyOpacity(tweet, props.from, props.to),
            clusterIndex: assignment?.clusterIndex ?? clusterKeys.length - 1,
            addedAtMs: nowMs,
          };
        });

        setNodes(nextNodes);
        nodesRef.current = nextNodes;
        setIsLoading(false);

        if (typeof props.onTrending === "function" && Array.isArray(data?.trending)) {
          // If current highlight is no longer present, clear it.
          const trendingKeys = new Set(data.trending.map((t) => t.keyword));
          if (props.highlightKeyword && !trendingKeys.has(props.highlightKeyword)) {
            props.onTrending(null);
          }
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load tweets");
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [props.from, props.to, categoriesKey, props.categories, props.highlightKeyword, props.onTrending]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;

      canvas.width = Math.floor(width * window.devicePixelRatio);
      canvas.height = Math.floor(height * window.devicePixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);

      simulationRef.current?.force("center", forceCenter(width / 2, height / 2));
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (simulationRef.current) {
      simulationRef.current.stop();
      simulationRef.current = null;
    }

    const width = container.clientWidth;
    const height = container.clientHeight;
    const clusterCount = Math.max(1, Math.max(...nodes.map((n) => n.clusterIndex)) + 1);

    const clusterCenters = Array.from({ length: clusterCount }, (_, idx) => {
      const angle = (idx / clusterCount) * Math.PI * 2;
      const radius = Math.min(width, height) * 0.22;
      return {
        x: width / 2 + Math.cos(angle) * radius,
        y: height / 2 + Math.sin(angle) * radius,
      };
    });

    const simulation = forceSimulation(nodes)
      .alpha(1)
      .alphaDecay(0.03)
      .velocityDecay(0.25)
      .force("center", forceCenter(width / 2, height / 2))
      .force("charge", forceManyBody().strength(-18))
      .force("collide", forceCollide<BubbleNode>().radius((d) => d.bubble_radius + 2).iterations(2))
      .force(
        "clusterX",
        forceX<BubbleNode>((d) => clusterCenters[d.clusterIndex]?.x ?? width / 2).strength(0.06),
      )
      .force(
        "clusterY",
        forceY<BubbleNode>((d) => clusterCenters[d.clusterIndex]?.y ?? height / 2).strength(0.06),
      );

    simulationRef.current = simulation;

    const render = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      ctx.clearRect(0, 0, width, height);

      // subtle depth fog
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.fillRect(0, 0, width, height);

      const nowMs = Date.now();
      const highlight = props.highlightKeyword?.toLowerCase().trim() ?? null;
      const hoveredId = hoveredTweetId;

      for (const node of nodes) {
        const ageMs = nowMs - node.addedAtMs;
        const enter = clamp(ageMs / 500, 0, 1);
        const effectiveOpacity = node.opacity * enter;

        const color = CATEGORY_COLORS[node.author_category] ?? "rgba(255,255,255,0.6)";
        const isHighlighted = highlight
          ? node.text.toLowerCase().includes(highlight)
          : true;

        const shouldDim = highlight ? !isHighlighted : false;
        const isHovered = hoveredId === node.id;
        ctx.globalAlpha = shouldDim ? effectiveOpacity * 0.2 : effectiveOpacity;
        drawGlowBubble(ctx, node, color, Boolean(isHovered || (highlight && isHighlighted)));
      }

      ctx.globalAlpha = 1;
      animationFrameRef.current = window.requestAnimationFrame(render);
    };

    animationFrameRef.current = window.requestAnimationFrame(render);

    return () => {
      simulation.stop();
      if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current);
    };
  }, [nodes, props.highlightKeyword, hoveredTweetId]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const maxX = Math.max(8, rect.width - 380);
      const maxY = Math.max(8, rect.height - 220);
      setCursor({ x: clamp(x + 14, 8, maxX), y: clamp(y + 14, 8, maxY) });

      const nodes = nodesRef.current;
      if (!nodes || nodes.length === 0) {
        setHoveredTweetId(null);
        return;
      }

      let best: BubbleNode | null = null;
      let bestDist2 = Number.POSITIVE_INFINITY;
      for (const node of nodes) {
        const dx = node.x - x;
        const dy = node.y - y;
        const dist2 = dx * dx + dy * dy;
        const r = node.bubble_radius + 3;
        if (dist2 <= r * r && dist2 < bestDist2) {
          best = node;
          bestDist2 = dist2;
        }
      }

      setHoveredTweetId(best ? best.id : null);
    };

    const handleMouseLeave = () => setHoveredTweetId(null);
    const handleClick = () => {
      if (hoveredTweetId) setSelectedTweetId(hoveredTweetId);
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);
    container.addEventListener("click", handleClick);
    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
      container.removeEventListener("click", handleClick);
    };
  }, [hoveredTweetId]);

  const hoveredTweet = hoveredTweetId ? nodes.find((n) => n.id === hoveredTweetId) ?? null : null;
  const selectedTweet = selectedTweetId ? nodes.find((n) => n.id === selectedTweetId) ?? null : null;

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <canvas ref={canvasRef} className="absolute inset-0" />
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-white/70">
          Loading tweets…
        </div>
      ) : null}
      {error ? (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-red-200">
          {error}
        </div>
      ) : null}
      {!isLoading && !error && nodes.length === 0 ? (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">
          No tweets in this window.
        </div>
      ) : null}

      {selectedTweet ? (
        <TweetCard
          tweet={selectedTweet}
          expanded
          position={cursor}
          onClose={() => setSelectedTweetId(null)}
        />
      ) : hoveredTweet ? (
        <TweetCard tweet={hoveredTweet} expanded={false} position={cursor} />
      ) : null}
    </div>
  );
}
