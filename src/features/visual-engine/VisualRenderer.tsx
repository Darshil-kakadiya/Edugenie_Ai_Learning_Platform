"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import mermaid from 'mermaid';
import {
    ReactFlow,
    Background,
    Controls,
    Panel,
    useNodesState,
    useEdgesState,
    Node,
    Edge,
    Handle,
    Position,
    MarkerType,
    useReactFlow,
    ReactFlowProvider
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { X, ZoomIn, ZoomOut, Maximize2, Minimize2, Download, Layers, BarChart, Loader2, RotateCcw, Move, BookOpen, Zap, Sparkles, Check, GitBranch } from 'lucide-react';
import { ResponsiveContainer, BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area } from 'recharts';
import dagre from 'dagre';
import { createPortal } from 'react-dom';

// --- GRAPH RENDERER ---
// --- GRAPH RENDERER ---
const COLORS = [
    '#818cf8', // Indigo 400 (Vibrant)
    '#0ea5e9', // Sky 500 (Vibrant blue)
    '#f472b6', // Pink 400 (Vibrant)
    '#22d3ee', // Cyan 400
    '#fbbf24', // Amber 400
    '#34d399', // Emerald 400
    '#a78bfa', // Violet 400
    '#f87171'  // Red 400
];


// Helper to assign icons based on keywords
const getIconForLabel = (label: string) => {
    const l = label.toLowerCase();
    if (l.includes('definition') || l.includes('what is') || l.includes('intro')) return <BookOpen size={16} />;
    if (l.includes('type') || l.includes('category') || l.includes('class')) return <Layers size={16} />;
    if (l.includes('advantage') || l.includes('benefit') || l.includes('pro')) return <Zap size={16} />;
    if (l.includes('disadvantage') || l.includes('con') || l.includes('limit')) return <X size={16} />;
    if (l.includes('step') || l.includes('process') || l.includes('phase')) return <RotateCcw size={16} />;
    if (l.includes('example') || l.includes('case') || l.includes('instance')) return <Sparkles size={16} />;
    if (l.includes('conclude') || l.includes('summary') || l.includes('final')) return <Check size={16} />;
    if (l.includes('data') || l.includes('stat') || l.includes('number')) return <BarChart size={16} />;
    if (l.includes('tech') || l.includes('system') || l.includes('architecture')) return <Layers size={16} />;
    return <GitBranch size={16} />;
};

// --- CUSTOM MINDMAP NODE ---
const MindmapNode = ({ data, selected, theme }: any) => {
    const isDark = data.theme === 'dark';
    
    return (
        <div className={`px-6 py-4 rounded-[2rem] border-2 transition-all duration-500 flex flex-col items-center justify-center text-center font-black min-w-[220px] min-h-[70px] shadow-2xl relative group
            ${selected ? 'ring-4 ring-indigo-400 ring-offset-4 scale-110 !z-[5000]' : ''}
            ${isDark
                ? 'bg-slate-900/90 border-indigo-500/50 text-white shadow-indigo-950/50 backdrop-blur-xl'
                : 'bg-white/90 border-indigo-600/30 text-slate-800 shadow-indigo-200/50 backdrop-blur-xl'}`}
            style={{
                opacity: data.opacity ?? 1,
                fontSize: '15px',
                background: isDark 
                    ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.8))' 
                    : 'linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 252, 0.8))',
            }}
        >
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity">
                {String(data.label || 'Node').split(' ')[0]}
            </div>

            <div className="max-w-[280px] break-words leading-tight flex items-center gap-3">
                <span>{String(data.label || 'Concept')}</span>
            </div>

            <Handle type="target" position={Position.Top} className="!opacity-0 !w-0 !h-0" />
            <Handle type="source" position={Position.Bottom} className="!opacity-0 !w-0 !h-0" />
        </div>
    );
};

export const GraphRenderer = ({ data }: { data: any }) => {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const chartRef = useRef<HTMLDivElement>(null);
    // Gracefully handle both legacy arrays and new {type, data} objects
    const chartData = Array.isArray(data) ? data : (data?.data || []);
    const chartType = !Array.isArray(data) && data?.type ? data.type : 'bar_chart';

    if (!chartData || !Array.isArray(chartData) || chartData.length === 0) {
        return (
            <div className="h-[200px] w-full bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center text-slate-400 text-sm italic">
                Data missing or invalid for {chartType.replace('_', ' ')}
            </div>
        );
    }

    // 1. Process data to ensure numeric values and normalize keys
    const processedData = useMemo(() => {
        if (!chartData || !Array.isArray(chartData)) return [];

        return chartData.map((item: any) => {
            const newItem: any = {};
            
            // Identify the primary label key (name, label, category, subject, etc.)
            let labelKey = '';
            
            Object.keys(item).forEach(key => {
                const lowerKey = key.toLowerCase();
                const val = item[key];

                if (!labelKey && typeof val === 'string' && !['id', 'year', 'date'].includes(lowerKey)) {
                    labelKey = key;
                }

                if (lowerKey === 'name' || lowerKey === 'label' || lowerKey === 'category') {
                    newItem['name'] = val;
                } else if (key !== 'id') {
                    // Try to parse number for non-label keys
                    if (typeof val === 'number') {
                        newItem[key] = val;
                    } else if (typeof val === 'string') {
                        // Strip non-numeric except dot and minus
                        const parsed = parseFloat(val.replace(/[^\d.-]/g, ''));
                        if (!isNaN(parsed)) newItem[key] = parsed;
                        else newItem[key] = 0;
                    } else {
                        newItem[key] = 0;
                    }
                }
            });

            // If we found a string label but 'name' isn't set, use it
            if (labelKey && !newItem['name']) {
                newItem['name'] = item[labelKey];
            }
            
            // Special case: if Year is the only label-like thing, use it
            if (!newItem['name'] && item['Year']) newItem['name'] = item['Year'];

            // Fallback for missing name
            if (!newItem['name']) newItem['name'] = 'Item';

            return newItem;
        });
    }, [chartData]);
    
    // 2. Identify numeric data keys and their ranges for scale detection
    const firstItem = processedData[0] || {};
    const dataKeys = Object.keys(firstItem).filter(k => 
        k !== 'name' && k !== 'id' && typeof firstItem[k] === 'number' && k.toLowerCase() !== 'year'
    );

    const keyStats = useMemo(() => {
        const stats: Record<string, { min: number, max: number }> = {};
        dataKeys.forEach(key => {
            const vals = processedData.map(d => d[key]);
            stats[key] = {
                min: Math.min(...vals),
                max: Math.max(...vals)
            };
        });
        return stats;
    }, [processedData, dataKeys]);

    // Group keys into two axes if needed (large scale difference)
    const axisGroups = useMemo(() => {
        if (dataKeys.length <= 1) return { left: dataKeys, right: [] };
        
        const left: string[] = [dataKeys[0]];
        const right: string[] = [];
        
        const firstMax = keyStats[dataKeys[0]]?.max || 1;
        
        for (let i = 1; i < dataKeys.length; i++) {
            const currentMax = keyStats[dataKeys[i]]?.max || 0;
            // If scale difference is more than 50x, put in separate axis
            if (currentMax > firstMax * 50 || firstMax > currentMax * 50) {
                right.push(dataKeys[i]);
            } else {
                left.push(dataKeys[i]);
            }
        }
        
        return { left, right };
    }, [dataKeys, keyStats]);
    
    // 3. Identify the main value key for single-bar charts
    const mainValueKey = dataKeys.includes('value') 
        ? 'value' 
        : (dataKeys.includes('Amount') ? 'Amount' : (dataKeys.length > 0 ? dataKeys[0] : 'value'));


    const renderChart = () => {
        const margin = { top: 20, right: 30, left: 10, bottom: 10 };

        switch (chartType) {
            case 'pie_chart':
                return (
                    <PieChart>
                        <Pie
                            data={processedData}
                            cx="50%"
                            cy="50%"
                            innerRadius={isFullscreen ? 100 : 70}
                            outerRadius={isFullscreen ? 160 : 110}
                            paddingAngle={5}
                            dataKey={mainValueKey}
                            nameKey="name"
                            label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                            labelLine={false}
                            animationDuration={1500}
                        >
                            {processedData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.2)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                            itemStyle={{ color: '#1e293b', fontWeight: 'bold' }}
                        />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                    </PieChart>
                );
            case 'line_chart':
                return (
                    <LineChart data={processedData} margin={margin}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                        <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: COLORS[0], fontSize: 12 }} />
                        {axisGroups.right.length > 0 && (
                            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: COLORS[axisGroups.left.length % COLORS.length], fontSize: 12 }} />
                        )}
                        <Tooltip
                            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.2)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '10px' }} />
                        {dataKeys.map((key, index) => (
                            <Line 
                                key={key}
                                yAxisId={axisGroups.right.includes(key) ? "right" : "left"}
                                type="monotone" 
                                dataKey={key} 
                                stroke={COLORS[index % COLORS.length]} 
                                strokeWidth={4} 
                                dot={{ r: 6, fill: COLORS[index % COLORS.length], strokeWidth: 3, stroke: '#fff' }} 
                                activeDot={{ r: 8, strokeWidth: 0 }} 
                                animationDuration={1500}
                            />
                        ))}
                    </LineChart>
                );
            case 'area_chart':
                return (
                    <AreaChart data={processedData} margin={{ top: 20, right: 30, left: 10, bottom: 10 }}>
                        <defs>
                            {dataKeys.map((key, index) => (
                                <linearGradient key={`gradient-${key}`} id={`color-${key}`} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0.3} />
                                    <stop offset="95%" stopColor={COLORS[index % COLORS.length]} stopOpacity={0} />
                                </linearGradient>
                            ))}
                        </defs>
                        <CartesianGrid 
                            strokeDasharray="3 3" 
                            vertical={false} 
                            stroke="rgba(255,255,255,0.05)" 
                        />
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 500 }} 
                            dy={10}
                        />
                        <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 11, fontWeight: 500 }} 
                        />
                        <Tooltip
                            contentStyle={{ 
                                backgroundColor: 'rgba(15, 23, 42, 0.8)', 
                                backdropFilter: 'blur(16px)', 
                                borderRadius: '16px', 
                                border: '1px solid rgba(255, 255, 255, 0.1)', 
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                                padding: '12px 16px'
                            }}
                            itemStyle={{ fontWeight: 600, fontSize: '12px' }}
                            labelStyle={{ color: '#fff', fontWeight: 800, marginBottom: '8px', fontSize: '13px' }}
                            cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 1 }}
                        />
                        <Legend 
                            verticalAlign="bottom" 
                            align="center" 
                            iconType="circle" 
                            iconSize={8}
                            wrapperStyle={{ paddingTop: '20px', fontWeight: 500, fontSize: '13px', color: 'rgba(255,255,255,0.7)' }} 
                        />
                        {dataKeys.map((key, index) => (
                            <Area 
                                key={key}
                                type="monotone" 
                                dataKey={key} 
                                stroke={COLORS[index % COLORS.length]} 
                                strokeWidth={3}
                                fillOpacity={1} 
                                fill={`url(#color-${key})`} 
                                animationDuration={2000}
                                activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2, fill: COLORS[index % COLORS.length] }}
                            />
                        ))}
                    </AreaChart>
                );
            case 'comparison_chart':
            case 'mixed_chart':
                return (
                    <ReBarChart data={processedData} margin={margin}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 700 }} />
                        <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: COLORS[0], fontSize: 12, fontWeight: 700 }} />
                        {axisGroups.right.length > 0 && (
                            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: COLORS[axisGroups.left.length % COLORS.length], fontSize: 12, fontWeight: 700 }} />
                        )}
                        <Tooltip
                            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.2)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '20px' }} />
                        {dataKeys.map((key, index) => {
                            const isSecondary = axisGroups.right.includes(key);
                            const useLine = chartType === 'mixed_chart' && index > 0;
                            
                            return useLine ? (
                                <Line 
                                    key={key}
                                    yAxisId={isSecondary ? "right" : "left"}
                                    type="monotone"
                                    dataKey={key}
                                    stroke={COLORS[index % COLORS.length]}
                                    strokeWidth={4}
                                    dot={{ r: 6, fill: COLORS[index % COLORS.length], strokeWidth: 3, stroke: '#fff' }}
                                    animationDuration={1500}
                                />
                            ) : (
                                <Bar 
                                    key={key} 
                                    yAxisId={isSecondary ? "right" : "left"}
                                    dataKey={key} 
                                    fill={COLORS[index % COLORS.length]} 
                                    radius={[6, 6, 0, 0]} 
                                    animationDuration={1000 + (index * 200)}
                                    barSize={40}
                                />
                            );
                        })}
                    </ReBarChart>
                );
            case 'comparison_table':
                return (
                    <div className="flex flex-col gap-8 h-full overflow-y-auto custom-scrollbar p-2">
                        <div className="overflow-x-auto rounded-3xl border border-slate-200/60 shadow-xl bg-white/60 backdrop-blur-md">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-slate-50/80 border-b border-slate-200/60">
                                    <tr>
                                        <th className="px-8 py-5 text-xs font-black text-slate-500 uppercase tracking-[0.2em]">Metric</th>
                                        {processedData.map((item: any, i: number) => (
                                            <th key={i} className="px-8 py-5 text-xs font-black text-indigo-600 uppercase tracking-[0.2em]">{item.name}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100/60">
                                    {dataKeys.map((key) => (
                                        <tr key={key} className="hover:bg-indigo-50/30 transition-all duration-300">
                                            <td className="px-8 py-5 text-sm font-black text-slate-800 capitalize tracking-tight bg-slate-50/30">{key.replace(/_/g, ' ')}</td>
                                            {processedData.map((item: any, i: number) => (
                                                <td key={i} className="px-8 py-5 text-sm font-bold text-slate-600">{item[key]}</td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="h-[400px] w-full shrink-0 p-4 rounded-[2.5rem] bg-white/40 border border-white/60 shadow-inner">
                            <ResponsiveContainer width="100%" height="100%">
                                <ReBarChart data={processedData} margin={margin}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 700 }} />
                                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: COLORS[0], fontSize: 12, fontWeight: 700 }} />
                                    {axisGroups.right.length > 0 && (
                                        <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: COLORS[axisGroups.left.length % COLORS.length], fontSize: 12, fontWeight: 700 }} />
                                    )}
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', borderRadius: '24px', border: '1px solid rgba(255, 255, 255, 0.2)', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '24px' }} />
                                    {dataKeys.map((key, index) => {
                                        const isSecondary = axisGroups.right.includes(key);
                                        // Use line for secondary axis in comparison table view for visual distinction
                                        const useLine = isSecondary || (dataKeys.length > 2 && index > 1);
                                        
                                        return useLine ? (
                                            <Line 
                                                key={key}
                                                yAxisId={isSecondary ? "right" : "left"}
                                                type="monotone"
                                                dataKey={key}
                                                stroke={COLORS[index % COLORS.length]}
                                                strokeWidth={3}
                                                dot={{ r: 4 }}
                                            />
                                        ) : (
                                            <Bar 
                                                key={key} 
                                                yAxisId={isSecondary ? "right" : "left"}
                                                dataKey={key} 
                                                fill={COLORS[index % COLORS.length]} 
                                                radius={[8, 8, 0, 0]} 
                                                animationDuration={1000 + (index * 200)}
                                                barSize={32}
                                            />
                                        );
                                    })}
                                </ReBarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                );
            case 'bar_chart':
            default:
                return (
                    <ReBarChart data={processedData} margin={margin}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }} interval={0} />
                        <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: COLORS[0], fontSize: 12, fontWeight: 700 }} />
                        {axisGroups.right.length > 0 && (
                            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: COLORS[axisGroups.left.length % COLORS.length], fontSize: 12, fontWeight: 700 }} />
                        )}
                        <Tooltip
                            contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.9)', backdropFilter: 'blur(8px)', borderRadius: '20px', border: '1px solid rgba(255, 255, 255, 0.2)', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="top" height={36} wrapperStyle={{ paddingBottom: '10px' }} />
                        {dataKeys.length > 1 ? (
                            dataKeys.map((key, index) => (
                                <Bar 
                                    key={key}
                                    yAxisId={axisGroups.right.includes(key) ? "right" : "left"}
                                    dataKey={key} 
                                    fill={COLORS[index % COLORS.length]} 
                                    radius={[8, 8, 0, 0]} 
                                    animationDuration={1500}
                                    barSize={processedData.length === 1 ? 60 : 24}
                                />
                            ))
                        ) : (
                            <Bar 
                                yAxisId="left"
                                dataKey={mainValueKey} 
                                fill={COLORS[0]} 
                                radius={[8, 8, 0, 0]} 
                                animationDuration={1500}
                                barSize={processedData.length === 1 ? 80 : 48}
                            />
                        )}
                    </ReBarChart>
                );

        }
    };

    const toggleFullscreen = () => setIsFullscreen(!isFullscreen);

    const downloadGraph = useCallback(() => {
        if (!chartRef.current) return;

        import('html-to-image').then((htmlToImage) => {
            htmlToImage.toPng(chartRef.current as HTMLElement, {
                backgroundColor: '#ffffff',
                pixelRatio: 2,
            }).then((dataUrl) => {
                const a = document.createElement('a');
                a.setAttribute('download', 'graph.png');
                a.setAttribute('href', dataUrl);
                a.click();
            }).catch(e => console.error("Graph export failed:", e));
        });
    }, []);

    const ChartMainContent = (
        <div 
            ref={chartRef} 
            className={`flex-1 p-6 md:p-10 min-h-0 overflow-hidden relative transition-all duration-500 ${chartType === 'area_chart' ? 'bg-[#020617] rounded-b-[3rem]' : 'bg-slate-50/30'}`}
        >
            {chartType === 'area_chart' && (
                <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500/10 to-transparent pointer-events-none" />
            )}
            
            {chartType === 'comparison_table' ? (
                renderChart()
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                    {renderChart()}
                </ResponsiveContainer>
            )}
        </div>
    );

    const ChartHeader = ({ isFull }: { isFull?: boolean }) => (
        <div className={`p-6 px-8 flex items-center justify-between border-b border-slate-100 ${isFull ? 'bg-white/60' : 'bg-white/40'}`}>
            <div className="flex items-center gap-4">
                <div className={`p-2.5 rounded-xl text-white shadow-lg ${chartType.includes('pie') ? 'bg-rose-500 shadow-rose-100' : 'bg-indigo-500 shadow-indigo-100'}`}>
                    <BarChart size={20} />
                </div>
                <div>
                    <h2 className={`font-black tracking-tight ${isFull ? 'text-2xl text-slate-900' : 'text-sm text-slate-700'}`}>
                        {isFull ? 'Data Analytics' : chartType.replace('_', ' ').toUpperCase()}
                    </h2>
                    {isFull && <p className="text-xs font-bold uppercase tracking-widest text-indigo-500 opacity-80">Intelligence Engine</p>}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={downloadGraph}
                    className={`p-2 rounded-xl transition-all active:scale-95 ${isFull ? 'bg-white hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border border-slate-100 shadow-sm' : 'opacity-0 group-hover:opacity-100 bg-white/80 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border border-white'}`}
                    title="Export PNG"
                >
                    <Download size={16} />
                </button>
                <button
                    onClick={toggleFullscreen}
                    className={`p-2 rounded-xl transition-all active:scale-95 ${isFull ? 'bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 border border-slate-100 shadow-sm' : 'opacity-0 group-hover:opacity-100 bg-white/80 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border border-white'}`}
                >
                    {isFull ? <X size={24} /> : <Maximize2 size={16} />}
                </button>
            </div>
        </div>
    );

    if (isFullscreen) {
        return createPortal(
            <div
                className="fixed inset-0 z-[99999] bg-slate-950/70 backdrop-blur-2xl flex items-center justify-center p-4 md:p-10 animate-fade-in"
                onClick={(e) => { if (e.target === e.currentTarget) toggleFullscreen(); }}
            >
                <div className="glass-panel rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.4)] border-white/40 overflow-hidden flex flex-col w-full h-full bg-white/95 backdrop-blur-md max-w-7xl animate-scale-in">
                    <ChartHeader isFull />
                    {ChartMainContent}
                </div>
            </div>,
            document.body
        );
    }

    return (
        <div className="h-[420px] w-full glass-panel rounded-[3rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border-white/40 overflow-hidden bg-white/60 backdrop-blur-xl relative group transition-all duration-700 hover:shadow-[0_30px_70px_rgba(99,102,241,0.15)] hover:border-indigo-100/50 flex flex-col">
            <ChartHeader />
            {ChartMainContent}
        </div>
    );
};
// --- HELPER TO CONVERT AI MARKDOWN BLOCKS TO HTML FOR TIPTAP ---
import { extractJSON as sharedExtractJSON, stripMarkdown as sharedStripMarkdown } from '@/lib/ai-utils';

export const stripMarkdown = sharedStripMarkdown;

/**
 * A small internal component to render mixed markdown and visual blocks.
 * Used for Side Panels (Mindmap Explanation, Viva Prep, etc.)
 */
export const FormattedContent = ({ content, theme }: { content: string, theme?: 'light' | 'dark' }) => {
    if (!content) return null;

    // Split content by our custom tags to render components in between
    const parts = content.split(/(<mermaid-node>[\s\S]*?<\/mermaid-node>|<graph-node>[\s\S]*?<\/graph-node>|<flowchart-node>[\s\S]*?<\/flowchart-node>)/gi);

    return (
        <div className="space-y-6">
            {parts.map((part, i) => {
                if (part.startsWith('<mermaid-node>')) {
                    const chartCode = part.replace('<mermaid-node>', '').replace('</mermaid-node>', '').trim();
                    return <div key={i} className="my-4"><Mermaid chart={chartCode} /></div>;
                }
                if (part.startsWith('<flowchart-node>')) {
                    const jsonStr = part.replace('<flowchart-node>', '').replace('</flowchart-node>', '').trim();
                    try {
                        const data = JSON.parse(extractJSON(jsonStr));
                        return <div key={i} className="my-4"><FlowchartRenderer data={data} /></div>;
                    } catch (e) {
                        return <div key={i} className="text-rose-500 text-xs italic p-2 border border-rose-100 rounded">Invalid Flowchart Data</div>;
                    }
                }
                if (part.startsWith('<graph-node>')) {
                    const jsonStr = part.replace('<graph-node>', '').replace('</graph-node>', '').trim();
                    try {
                        const data = JSON.parse(extractJSON(jsonStr));
                        return <div key={i} className="my-4 h-[300px]"><GraphRenderer data={data} /></div>;
                    } catch (e) {
                        return <div key={i} className="text-rose-500 text-xs italic p-2 border border-rose-100 rounded">Invalid Chart Data</div>;
                    }
                }
                
                // Regular markdown/HTML text
                return (
                    <div 
                        key={i} 
                        className={`prose prose-sm max-w-none ${theme === 'dark' ? 'prose-invert prose-p:text-slate-300' : 'prose-p:text-slate-600'} prose-pre:bg-slate-900 prose-pre:text-slate-100 prose-headings:font-black`}
                        dangerouslySetInnerHTML={{ __html: part }} 
                    />
                );
            })}
        </div>
    );
};

// --- HELPER TO EXTRACT JSON FROM TEXT (Handles AI conversational fluff with balanced matching) ---
export const extractJSON = sharedExtractJSON;

// --- HELPER TO EXTRACT MERMAID CODE FROM TEXT ---
export const extractMermaid = (text: string) => {
    // 1. Check if the AI strictly wrapped it inside mermaid markdown first
    const mdMatch = text.match(/```mermaid\s*([\s\S]*?)```/i);
    let clean = text;
    if (mdMatch) {
        clean = mdMatch[1].trim();
    } else {
        clean = text.trim();
    }
    // Fix common AI hallucinations in Mermaid syntax
    let sanitized = clean
        .replace(/<mermaid-node>/g, '').replace(/<\/mermaid-node>/g, '') // strip any processed tags
        .replace(/-->\|([^|]+)\|>/g, '-->|$1|') // fixes -->|Text|>
        .replace(/-\.->\|([^|]+)\|>/g, '-.->|$1|') // fixes -.->|Text|>
        .replace(/==>\|([^|]+)\|>/g, '==>|$1|') // fixes ==>|Text|>
        // FIX: Prepend "graph TD" if only LR/TD/etc. is specified
        .replace(/^\s*(TD|LR|TB|BT|RL)\s+/i, 'graph $1\n')
        // FIX: FORCE a newline after the chart type declaration
        // Handles mashed headers like "graph LRtitle", "graph TDNodeA", or "graph TD[NodeA]"
        .replace(/^(graph\s+(?:TD|LR|TB|BT|RL)|flowchart\s+(?:TD|LR|TB|BT|RL)|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)\s*([A-Za-z0-9\[\{\(])/gim, '$1\n$2')
        // FIX: Specifically handle the "title" keyword mashed with graph declaration
        .replace(/^(graph\s+(?:TD|LR|TB|BT|RL)|flowchart\s+(?:TD|LR|TB|BT|RL))title/gim, '$1\ntitle')
        // FIX: FORCE a newline between chained node definitions
        // Targets: ]Node [, ]Node(, ]Node{, etc.
        .replace(/([\]\)\}])\s*([A-Za-z0-9_][^\]\)\}]*?)\s*([\[\(\{])/g, (match, close, id, open) => {
            // Protect arrows and common relationship syntax
            if (id.includes('-->') || id.includes('---') || id.includes('==>') || id.includes('-.->') || id.includes('--|') || id.includes('==|')) {
                return match;
            }
            return `${close}\n${id.trim().replace(/\s+/g, '_')}${open}`;
        })
        // FIX: Ensure starting node IDs with spaces are underscored, but strictly PROTECT chart headers
        .split('\n').map(line => {
            const isHeader = /^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)(\s+|$)/i.test(line);
            if (isHeader) return line;
            return line.replace(/^([A-Za-z0-9_][A-Za-z0-9_\s]*?)\s*([\[\(\{])/g, (match, id, open) => {
                // If the ID itself is a keyword, don't underscore it
                if (/^(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|pie|gantt|journey|gitGraph)$/i.test(id.trim())) return match;
                return id.trim().replace(/\s+/g, '_') + open;
            });
        }).join('\n')
        // FIX: Missing newline between words/nodes that have a significant gap or connect to an arrow
        // e.g., "Bootloader    Bootloader-->|Loads|" -> "Bootloader\nBootloader-->|Loads|"
        .replace(/([a-zA-Z0-9_>\|\]\}\)])\s{2,}([a-zA-Z0-9_])/g, '$1\n$2')
        // FIX: AI embedding unquoted JSON in labels e.g. Node[{"key":"val"}]
        // This causes "expecting TAGEND, got DIAMOND_START" because { is a diamond shape
        .replace(/(\[|\(|\{)\s*({[\s\S]*?})\s*(\]|\)|\})/g, (match, open, content, close) => {
            // Clean content to be safe for a label
            const safeContent = content.replace(/"/g, "'").replace(/\n/g, ' ');
            return `${open}"${safeContent}"${close}`;
        })
        // FIX: Ensure newlines before common keywords to prevent mash-ups
        .replace(/([\]\)}])\s*(class|style|linkStyle|click|subgraph|end)\s/gi, '$1\n$2 ')
        // FIX: Keywords mashed together e.g. "width:2pxclass" or "End end"
        .replace(/([0-9]+px)(class|style|end)/gi, '$1 $2')
        // FIX: Quote labels containing parentheses or spaces inside shapes (Mermaid can be picky about this)
        .replace(/([A-Za-z0-9_]+)\[(?![ "'])([^"\]\n\r]*?[\(\s][^"\]\n\r]*?)\]/g, '$1["$2"]')
        .replace(/([A-Za-z0-9_]+)\((?![ "'])([^"\n\r]*?[\(\s][^"\n\r]*?)\)/g, (match, id, content) => {
            if (content.includes('-->') || content.includes('---') || content.includes('==>') || content.includes('-.->')) return match;
            return `${id}("${content}")`;
        })
        .replace(/([A-Za-z0-9_]+)\{(?![ "'])([^"\}\n\r]*?[\(\s][^"\}\n\r]*?)\}/g, '$1{"$2"}')

    const mermaidKeywords = [
        /^graph\s/i, /^flowchart\s/i, /^sequenceDiagram/i, /^classDiagram/i,
        /^stateDiagram/i, /^erDiagram/i, /^pie/i, /^gantt/i, /^journey/i, /^gitGraph/i
    ];

    const trimmedSanitized = sanitized.trim();
    const isMermaid = mermaidKeywords.some(regex => regex.test(trimmedSanitized));

    if (isMermaid) {
        // Chop off common conversational fluff that breaks the parser at the end
        const explanationMatch = sanitized.match(/\n\s*(This (diagram|chart)|Here is|Note:|The above|In this diagram)/i);
        if (explanationMatch && explanationMatch.index) {
            sanitized = sanitized.substring(0, explanationMatch.index);
        }
        return sanitized.trim();
    }
    return sanitized.trim();
};

// --- MERMAID RENDERER ---
export const Mermaid = ({ chart }: { chart: string }) => {
    const ref = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [scale, setScale] = useState(1);
    const [position, setPosition] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const renderDiagram = async () => {
            if (!ref.current || !chart) return;

            try {
                setError(null);
                const cleanChart = extractMermaid(chart);
                if (!cleanChart) return;

                // CRITICAL: Initialize with base theme and premium variables
                mermaid.initialize({
                    startOnLoad: false,
                    theme: 'base',
                    themeVariables: {
                        primaryColor: '#6366f1',
                        primaryTextColor: '#fff',
                        primaryBorderColor: '#4f46e5',
                        lineColor: '#6366f1',
                        secondaryColor: '#ec4899',
                        tertiaryColor: '#f8fafc',
                        fontFamily: 'Inter, sans-serif',
                        fontSize: '16px',
                        nodeSpacing: 60,
                        rankSpacing: 60,
                    },
                    securityLevel: 'loose',
                });

                // Generate a truly unique ID that definitely starts with a letter
                const id = 'd' + Math.random().toString(36).substring(2, 11);
                const { svg } = await mermaid.render(id, cleanChart);

                if (isMounted && ref.current) {
                    ref.current.innerHTML = svg;
                    const svgElement = ref.current.querySelector('svg');

                    if (svgElement) {
                        svgElement.setAttribute('width', '100%');
                        svgElement.setAttribute('height', '100%');
                        svgElement.style.maxWidth = '100%';
                        svgElement.style.maxHeight = '100%';
                        svgElement.style.display = 'block';
                        // Remove fixed dimensions to allow our scaling container to work
                        svgElement.removeAttribute('style');
                        svgElement.style.filter = 'drop-shadow(0 10px 15px -3px rgb(0 0 0 / 0.1))';
                    }

                    // On first render OR fullscreen toggle, reset to a good default view
                    setScale(1);
                    setPosition({ x: 0, y: 0 });
                }
            } catch (err) {
                console.error("Mermaid Render Error:", err);
                if (isMounted) setError("Diagram syntax error or rendering failed. Please check the structure.");
            }
        };

        // Small delay to ensure DOM refs are stable after portal transitions
        const timer = setTimeout(renderDiagram, 50);
        return () => {
            isMounted = false;
            clearTimeout(timer);
        };
    }, [chart, isFullscreen]);

    const handleZoomIn = () => setScale(s => Math.min(s + 0.2, 3));
    const handleZoomOut = () => setScale(s => Math.max(s - 0.2, 0.5));
    const handleReset = () => {
        setScale(1);
        setPosition({ x: 0, y: 0 });
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (e.button !== 0) return; // Only left click
        setIsDragging(true);
        setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isDragging) return;
        setPosition({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
    };

    const handleMouseUp = () => setIsDragging(false);

    const handleWheel = (e: React.WheelEvent) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            setScale(s => Math.min(Math.max(s + delta, 0.5), 3));
        }
    };

    const toggleFullscreen = () => setIsFullscreen(!isFullscreen);

    const exportDiagram = useCallback((format: 'png' | 'svg') => {
        if (!ref.current) return;
        
        import('html-to-image').then((htmlToImage) => {
            const options = {
                backgroundColor: isFullscreen ? '#f8fafc' : 'transparent',
                pixelRatio: 2,
            };

            const exportPromise = format === 'png'
                ? htmlToImage.toPng(ref.current as HTMLElement, options)
                : htmlToImage.toSvg(ref.current as HTMLElement, options);

            exportPromise.then((dataUrl) => {
                const a = document.createElement('a');
                a.setAttribute('download', `diagram.${format}`);
                a.setAttribute('href', dataUrl);
                a.click();
            }).catch(e => console.error(`Diagram ${format.toUpperCase()} export failed:`, e));
        });
    }, [isFullscreen]);

    const DiagramControls = () => (
        <div
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            className={`absolute bottom-6 right-6 flex items-center gap-2 z-20 p-2 bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200 shadow-2xl transition-all duration-300 ${isFullscreen ? 'opacity-100 translate-y-0' : 'opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0'}`}
        >
            <button onClick={handleZoomIn} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-600 hover:text-indigo-600" title="Zoom In">
                <ZoomIn size={18} />
            </button>
            <button onClick={handleZoomOut} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-600 hover:text-indigo-600" title="Zoom Out">
                <ZoomOut size={18} />
            </button>
            <button onClick={handleReset} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-600 hover:text-indigo-600" title="Reset View">
                <RotateCcw size={18} />
            </button>
            <div className="w-px h-5 bg-slate-200 mx-1" />
            <button onClick={() => exportDiagram('png')} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-600 hover:text-indigo-600" title="Export PNG">
                <Download size={18} />
            </button>
            <button onClick={() => exportDiagram('svg')} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-600 hover:text-indigo-600" title="Export SVG">
                <Layers size={18} />
            </button>
            <div className="w-px h-5 bg-slate-200 mx-1" />
            <button onClick={toggleFullscreen} className="p-2.5 hover:bg-slate-100 rounded-xl transition-colors text-slate-600 hover:text-indigo-600" title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}>
                {isFullscreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
        </div>
    );

    const MainContent = (
        <div
            ref={containerRef}
            className={`relative overflow-hidden cursor-grab active:cursor-grabbing flex justify-center items-center ${isFullscreen ? 'flex-1 bg-slate-50/50' : 'h-full bg-white/50'}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onWheel={handleWheel}
        >
            <div
                ref={ref}
                className="transition-transform duration-200 ease-out will-change-transform flex justify-center items-center pointer-events-none"
                style={{
                    transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
                    transformOrigin: 'center center'
                }}
            />

            <div className={`absolute top-6 left-6 pointer-events-none transition-opacity duration-500 delay-200 ${isFullscreen ? 'opacity-60' : 'opacity-0 group-hover:opacity-60'}`}>
                <div className="flex items-center gap-3 backdrop-blur-md py-2 px-5 bg-white/60 rounded-full border border-white/60 shadow-sm">
                    <Move size={16} className="text-indigo-600" />
                    <span className="text-[10px] uppercase tracking-tighter font-black text-slate-600">Drag to Explore • Ctrl + Scroll to Zoom</span>
                </div>
            </div>

            <DiagramControls />
        </div>
    );

    if (error) {
        return (
            <div className="p-6 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-semibold flex items-center gap-3 animate-shake">
                <X size={20} className="shrink-0" />
                <span>{error}</span>
            </div>
        );
    }

    if (isFullscreen) {
        return createPortal(
            <div
                className="fixed inset-0 z-[99999] bg-slate-950/70 backdrop-blur-2xl flex items-center justify-center p-4 md:p-8 animate-fade-in"
                onClick={(e) => { if (e.target === e.currentTarget) toggleFullscreen(); }}
            >
                <div className="w-full h-full bg-white/95 backdrop-blur-md rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.4)] relative overflow-hidden flex flex-col animate-scale-in max-w-7xl border border-white/40">
                    <div className="p-8 px-10 border-b border-slate-100 flex items-center justify-between bg-white/60">
                        <div className="flex items-center gap-4">
                            <div className="p-3.5 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-200">
                                <Layers size={24} />
                            </div>
                            <div>
                                <h2 className="font-black text-2xl text-slate-900 tracking-tight">Interactive Knowledge Map</h2>
                                <p className="text-xs font-bold uppercase tracking-widest text-indigo-500 opacity-80">Full Detail View</p>
                            </div>
                        </div>
                        <button onClick={toggleFullscreen} className="p-3.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-2xl transition-all active:scale-90 bg-white border border-slate-100 shadow-sm">
                            <X size={28} />
                        </button>
                    </div>
                    {MainContent}
                </div>
            </div>,
            document.body
        );
    }

    return (
        <div className="relative group w-full h-[500px] bg-indigo-50/20 rounded-[3.5rem] border-2 border-white/60 shadow-[0_20px_60px_rgba(0,0,0,0.08)] overflow-hidden hover:shadow-[0_30px_80px_rgba(99,102,241,0.12)] transition-all duration-700 hover:border-indigo-100/50 hover:bg-white/40">
            {MainContent}
        </div>
    );
};

// --- REACT FLOW MINDMAP ---
interface MindmapProps {
    data: { nodes: Node[]; edges: Edge[] };
    onClose: () => void;
    documentContext?: string;
}

const MindmapInner = ({ data, onClose, documentContext }: MindmapProps) => {
    const [theme, setTheme] = useState<'light' | 'dark'>('light');
    const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
    const [explanation, setExplanation] = useState<{ status: 'idle' | 'loading' | 'done', content: string }>({ status: 'idle', content: '' });
    const mindmapRef = useRef<HTMLDivElement>(null);
    const { getNodes, setCenter } = useReactFlow();

    const nodeTypes = useMemo(() => ({
        mindmapNode: (props: any) => <MindmapNode {...props} theme={theme} />
    }), [theme]);

    // Helper to get all descendants of a node recursively
    const getDescendants = useCallback((nodeId: string, allEdges: Edge[]): Set<string> => {
        const descendants = new Set<string>();
        const stack = [nodeId];
        while (stack.length > 0) {
            const current = stack.pop()!;
            allEdges.forEach(edge => {
                if (edge.source === current && !descendants.has(edge.target)) {
                    descendants.add(edge.target);
                    stack.push(edge.target);
                }
            });
        }
        return descendants;
    }, []);

    const visibleNodeIds = useMemo(() => {
        if (!focusNodeId) return null;
        const descendants = getDescendants(focusNodeId, data.edges || []);
        descendants.add(focusNodeId);
        return descendants;
    }, [focusNodeId, data.edges, getDescendants]);

    const validNodesWithSubtree = useMemo(() => {
        if (!data || !data.nodes) return [];
        return data.nodes.map((node) => {
            const isVisible = !visibleNodeIds || visibleNodeIds.has(node.id);
            const isFocused = focusNodeId === node.id;
            const nodeLabel = String(node.data?.label || 'Concept');

            return {
                ...node,
                type: 'mindmapNode',
                selected: isFocused,
                data: {
                    ...node.data,
                    label: nodeLabel,
                    opacity: isVisible ? 1 : 0.65,
                    theme: theme
                },
                style: {
                    zIndex: isFocused ? 1000 : 1,
                    visibility: 'visible' as any,
                }
            } as any;
        });
    }, [data.nodes, theme, focusNodeId, visibleNodeIds]);

    const validEdgesWithSubtree = useMemo(() => {
        if (!data || !data.edges) return [];
        return data.edges.map(edge => {
            const isVisible = !visibleNodeIds || (visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target));
            const edgeLabel = edge.label || edge.data?.label || '';

            return {
                ...edge,
                animated: isVisible,
                label: String(edgeLabel || ''),
                labelStyle: {
                    fill: theme === 'dark' ? '#94a3b8' : '#475569',
                    fontWeight: 700,
                    fontSize: '12px'
                },
                labelBgPadding: [8, 4],
                labelBgBorderRadius: 4,
                labelBgStyle: {
                    fill: theme === 'dark' ? '#1e293b' : '#f8fafc',
                    fillOpacity: 0.8
                },
                style: {
                    stroke: theme === 'dark' ? '#818cf8' : '#4f46e5',
                    strokeWidth: isVisible ? 4 : 2,
                    opacity: isVisible ? 1 : 0.8,
                    strokeDasharray: '4 4',
                    strokeOpacity: 1,
                    transition: 'all 0.3s ease'
                },
                markerEnd: {
                    type: MarkerType.ArrowClosed,
                    color: theme === 'dark' ? '#818cf8' : '#6366f1'
                }
            } as any;
        });
    }, [data.edges, theme, visibleNodeIds]);

    const [nodes, setNodes, onNodesChange] = useNodesState(validNodesWithSubtree);
    const [edges, setEdges, onEdgesChange] = useEdgesState(validEdgesWithSubtree);

    const onConnect = useCallback(() => { }, []);

    // Re-sync state if data changes externally
    useEffect(() => {
        setNodes(validNodesWithSubtree);
        setEdges(validEdgesWithSubtree);
    }, [validNodesWithSubtree, validEdgesWithSubtree, setNodes, setEdges]);

    const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
        if (focusNodeId === node.id) {
            setFocusNodeId(null);
            return;
        }
        setFocusNodeId(node.id);
    }, [focusNodeId]);

    useEffect(() => {
        if (!focusNodeId) {
            setExplanation({ status: 'idle', content: '' });
            return;
        }

        const controller = new AbortController();
        setExplanation({ status: 'loading', content: '' });

        const fetchExplanation = async () => {
            try {
                const node = validNodesWithSubtree.find(n => n.id === focusNodeId);
                if (!node) return;
                // Determine lineage context
                let lineage = [node.data.label];
                let currentNodeId = node.id;
                let foundParent = true;

                while (foundParent) {
                    const parentEdge = validEdgesWithSubtree.find(e => e.target === currentNodeId);
                    if (parentEdge) {
                        const parentNode = validNodesWithSubtree.find(n => n.id === parentEdge.source);
                        if (parentNode && parentNode.data.label) {
                            lineage.unshift(parentNode.data.label);
                            currentNodeId = parentNode.id;
                        } else {
                            foundParent = false;
                        }
                    } else {
                        foundParent = false;
                    }
                }

                const lineageContext = lineage.length > 1
                    ? `Context: This concept belongs to the hierarchy "${lineage.join(" -> ")}". `
                    : "";

                const response = await fetch("/api/notesllm-engine", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    signal: controller.signal,
                    body: JSON.stringify({
                        engineId: 'AI_ENGINE',
                        featureId: 'mindmap_node_explanation',
                        prompt: `${lineageContext}Define and explain the concept "${node.data.label}" concisely within this specific context.`,
                        context: documentContext || ''
                    }),
                });

                if (!response.body) throw new Error("No response body");
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let bufferedContent = "";

                if (!controller.signal.aborted) {
                    setExplanation(prev => ({ ...prev, status: 'done' }));
                }

                while (true) {
                    const { done, value } = await reader.read();
                    if (done || controller.signal.aborted) break;
                    bufferedContent += decoder.decode(value);
                    setExplanation(prev => ({ ...prev, content: bufferedContent }));
                }
            } catch (error: any) {
                if (error.name === 'AbortError') return;
                console.error("Explanation fetch failed", error);
                setExplanation({ status: 'done', content: 'Failed to generate explanation.' });
            }
        };

        fetchExplanation();

        return () => {
            controller.abort();
        };
    }, [focusNodeId, documentContext, validEdgesWithSubtree, validNodesWithSubtree]);

    const exportMindmap = useCallback((format: 'png' | 'svg') => {
        const nodesBounds = getNodes();
        if (!nodesBounds || nodesBounds.length === 0) return;

        import('html-to-image').then((htmlToImage) => {
            const elem = mindmapRef.current?.querySelector('.react-flow__viewport') as HTMLElement;
            if (!elem) return;

            const options = {
                backgroundColor: theme === 'light' ? '#f8fafc' : '#0f172a',
                width: elem.scrollWidth,
                height: elem.scrollHeight,
                style: {
                    width: '100%',
                    height: '100%',
                    transform: 'translate(0, 0)'
                },
                pixelRatio: 2,
            };

            const exportPromise = format === 'png'
                ? htmlToImage.toPng(elem, options)
                : htmlToImage.toSvg(elem, options);

            exportPromise.then((dataUrl) => {
                const a = document.createElement('a');
                a.setAttribute('download', `mindmap.${format}`);
                a.setAttribute('href', dataUrl);
                a.click();
            }).catch(e => console.error(`Mindmap ${format.toUpperCase()} export failed:`, e));
        }).catch(err => {
            console.error("html-to-image import failed:", err);
        });
    }, [getNodes, theme]);

    return (
        <div className="fixed inset-0 z-[9999] bg-slate-900/40 backdrop-blur-2xl flex items-center justify-center p-4 md:p-10 animate-fade-in">
            <div className="w-full h-full glass-panel rounded-[3.5rem] shadow-[0_0_80px_rgba(99,102,241,0.25)] relative overflow-hidden flex flex-col border-white/40 animate-slide-up">
                <div className="p-8 border-b border-white/20 flex items-center justify-between bg-white/30">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-indigo-600 rounded-2xl text-white shadow-lg shadow-indigo-200/50 flex items-center justify-center">
                            <Layers size={24} />
                        </div>
                        <div>
                            <h2 className={`font-black text-2xl tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>Academic Mindmap</h2>
                            <p className="text-[10px] text-indigo-600 font-black uppercase tracking-[0.2em] opacity-90">INTERACTIVE KNOWLEDGE GRAPH</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')} className={`p-3 border rounded-2xl transition-all shadow-sm active:scale-95 text-xs font-bold ${theme === 'dark' ? 'bg-slate-800 text-white border-slate-700 hover:border-indigo-500' : 'bg-white text-slate-800 border-slate-200 hover:border-indigo-400'}`}>
                            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                        </button>
                        <button onClick={onClose} className={`p-3 border rounded-2xl transition-all shadow-sm active:scale-95 ${theme === 'dark' ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-rose-400 hover:border-rose-900' : 'bg-white text-slate-400 border-slate-200 hover:text-rose-500 hover:border-rose-100'}`}>
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <div className={`flex-1 relative ${theme === 'dark' ? 'bg-slate-900' : 'bg-slate-50/30'} flex overflow-hidden`}>
                    <div className="flex-1 relative h-full" ref={mindmapRef}>
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            onConnect={onConnect}
                            onNodeClick={onNodeClick}
                            nodeTypes={nodeTypes}
                            fitView
                            fitViewOptions={{ padding: 0.2, duration: 800 }}
                            colorMode={theme}
                            defaultEdgeOptions={{
                                type: 'smoothstep',
                                animated: true,
                            }}
                        >
                            <Background color={theme === 'dark' ? '#334155' : '#cbd5e1'} variant={'dots' as any} gap={20} size={1} />
                            <Controls className={`border rounded-xl shadow-lg !m-6 ${theme === 'dark' ? 'bg-slate-800 border-slate-700 text-white fill-white' : 'bg-white border-slate-200 text-slate-800 fill-slate-800'}`} />
                            <Panel position="top-right" className="m-6 flex flex-col gap-2">
                                <button
                                    onClick={() => exportMindmap('png')}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold shadow-xl transition-all active:scale-95 ${theme === 'dark' ? 'bg-slate-800 text-white border border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-800 border border-slate-50 hover:bg-slate-50'}`}
                                >
                                    <Download size={18} className="text-indigo-500" />
                                    <span className="text-sm">Export PNG</span>
                                </button>
                                <button
                                    onClick={() => exportMindmap('svg')}
                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-bold shadow-xl transition-all active:scale-95 ${theme === 'dark' ? 'bg-slate-800 text-white border border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-800 border border-slate-50 hover:bg-slate-50'}`}
                                >
                                    <Layers size={18} className="text-violet-500" />
                                    <span className="text-sm">Export SVG</span>
                                </button>
                            </Panel>
                        </ReactFlow>
                    </div>

                    {/* AI Explanation Side Panel */}
                    <div className={`h-full transition-all duration-300 ${focusNodeId ? 'w-[350px] opacity-100 border-l' : 'w-0 opacity-0 border-transparent'} ${theme === 'dark' ? 'bg-slate-800/80 border-slate-700 backdrop-blur-md' : 'bg-white/80 border-slate-200 backdrop-blur-md'} flex flex-col shrink-0 shadow-2xl`}>
                        {focusNodeId && (
                            <div className="p-6 h-full flex flex-col overflow-hidden">
                                <h3 className={`font-black text-xl mb-4 ${theme === 'dark' ? 'text-white' : 'text-slate-800'}`}>
                                    {String(validNodesWithSubtree.find(n => n.id === focusNodeId)?.data?.label || 'Concept')}
                                </h3>
                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                                    {explanation.status === 'loading' && !explanation.content && (
                                        <div className="flex items-center gap-3 text-indigo-500 animate-pulse font-medium">
                                            <Loader2 className="animate-spin" size={20} /> Generating...
                                        </div>
                                    )}
                                    <FormattedContent 
                                        content={stripMarkdown(explanation.content)} 
                                        theme={theme} 
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const Mindmap = (props: MindmapProps) => (
    <ReactFlowProvider>
        <MindmapInner {...props} />
    </ReactFlowProvider>
);

// Helper to layout nodes dynamically using dagre
const getLayoutedElements = (nodes: any[], edges: any[], direction = 'TB') => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    // Standard dimensions for our nodes based on the style block
    const nodeWidth = 240;
    const nodeHeight = 80;

    dagreGraph.setGraph({
        rankdir: direction,
        ranker: 'network-simplex',
        nodesep: 80,
        ranksep: 120,
        marginx: 50,
        marginy: 50
    });

    nodes.forEach((node) => {
        dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
    });

    edges.forEach((edge) => {
        if (edge.source && edge.target) {
            dagreGraph.setEdge(edge.source, edge.target);
        }
    });

    dagre.layout(dagreGraph);

    const layoutedNodes = nodes.map((node) => {
        const nodeWithPosition = dagreGraph.node(node.id);
        const x = nodeWithPosition ? nodeWithPosition.x : Math.random() * 500;
        const y = nodeWithPosition ? nodeWithPosition.y : Math.random() * 500;

        return {
            ...node,
            position: {
                x: x - nodeWidth / 2,
                y: y - nodeHeight / 2,
            },
        };
    });

    return { nodes: layoutedNodes, edges };
};

// Helper to convert AI text to React Flow format (Ultra Robust version)
export const parseMindmap = (text: string) => {
    try {
        const cleanJson = extractJSON(text);
        const json = JSON.parse(cleanJson);

        if (json.nodes && Array.isArray(json.nodes)) {
            // 1. Sanitize nodes and collect existing IDs (with de-duplication)
            const nodeIds = new Set();
            let parsedNodes: any[] = [];

            json.nodes.forEach((n: any, i: number) => {
                let nodeId = (n.id || n.ID || n.nodeId || n.key || (i + 1)).toString();
                // If ID is already used, append a suffix
                if (nodeIds.has(nodeId)) {
                    nodeId = `${nodeId}-dup-${i}`;
                }
                nodeIds.add(nodeId);
                const nodeLabel = n.label || n.text || n.title || n.name || n.header || n.data?.label || `Entity ${nodeId}`;
                parsedNodes.push({
                    id: nodeId,
                    data: { label: nodeLabel },
                    position: n.position || { x: 0, y: 0 }
                });
            });

            // 2. Sanitize edges and synthesize missing nodes (with ID de-duplication)
            let parsedEdges: any[] = [];
            const edgeIds = new Set();
            const edgePairs = new Set(); // Prevent duplicate source-target pairs

            if (json.edges && Array.isArray(json.edges)) {
                json.edges.forEach((e: any, i: number) => {
                    const source = (e.source || e.from || e.data?.source || "").toString();
                    const target = (e.target || e.to || e.data?.target || "").toString();

                    if (!source || !target) return;

                    // Prevent duplicate edges between the same two nodes
                    const edgePairKey = `${source}->${target}`;
                    if (edgePairs.has(edgePairKey)) return;
                    edgePairs.add(edgePairKey);

                    // Synthesize source if missing
                    if (!nodeIds.has(source)) {
                        parsedNodes.push({ id: source, data: { label: `Point ${source}` }, position: { x: 0, y: 0 } });
                        nodeIds.add(source);
                    }
                    // Synthesize target if missing
                    if (!nodeIds.has(target)) {
                        parsedNodes.push({ id: target, data: { label: `Details ${target}` }, position: { x: 0, y: 0 } });
                        nodeIds.add(target);
                    }

                    let edgeId = e.id?.toString() || `e-${source}-${target}-${i}`;
                    if (edgeIds.has(edgeId)) {
                        edgeId = `${edgeId}-unique-${i}`;
                    }
                    edgeIds.add(edgeId);

                    parsedEdges.push({
                        id: edgeId,
                        source,
                        target
                    });
                });
            }

            // 3. Apply dagre layout with dynamic direction
            const direction = json.type === 'comparison' ? 'LR' : 'TB';
            const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(parsedNodes, parsedEdges, direction);
            return { nodes: layoutedNodes, edges: layoutedEdges };
        }

        return {
            nodes: [{ id: '1', data: { label: text.substring(0, 50) || 'Main Concept' }, position: { x: 0, y: 0 } }],
            edges: []
        };
    } catch (e) {
        console.error("Mindmap Parse Error:", e);
        return {
            nodes: [{ id: '1', data: { label: text.substring(0, 50) || 'Main Concept' }, position: { x: 0, y: 0 } }],
            edges: []
        };
    }
};

// --- FLOWCHART RENDERER (For JSON format) ---
const FlowchartNode = ({ data }: any) => {
    const isStartOrEnd = data.type === 'start' || data.type === 'end';
    const isDecision = data.type === 'decision';
    
    return (
        <div className={`px-4 py-3 rounded-lg border-2 shadow-lg min-w-[150px] flex items-center justify-center text-center font-bold text-sm
            ${isStartOrEnd ? 'bg-indigo-600 border-indigo-700 text-white rounded-full px-6' : 
              isDecision ? 'bg-amber-100 border-amber-500 text-amber-900 rotate-45 aspect-square flex flex-col items-center justify-center' :
              'bg-white border-indigo-200 text-slate-800'}`}
        >
            <div className={isDecision ? '-rotate-45' : ''}>{data.text}</div>
            <Handle type="target" position={Position.Top} className="!opacity-0" />
            <Handle type="source" position={Position.Bottom} className="!opacity-0" />
        </div>
    );
};

const FlowchartInner = ({ data }: { data: any }) => {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const flowchartRef = useRef<HTMLDivElement>(null);
    const nodeTypes = useMemo(() => ({ flowchartNode: FlowchartNode }), []);
    const { getNodes } = useReactFlow();
    
    const layoutedData = useMemo(() => {
        if (!data || !data.steps) return { nodes: [], edges: [] };
        
        const rawNodes = data.steps.map((step: any) => ({
            id: String(step.id),
            type: 'flowchartNode',
            data: { ...step },
            position: { x: 0, y: 0 }
        }));

        const rawEdges = (data.connections || []).map((conn: any, i: number) => ({
            id: `e-${conn.from}-${conn.to}-${i}`,
            source: String(conn.from),
            target: String(conn.to),
            label: conn.label || '',
            type: 'smoothstep',
            animated: true,
            style: { strokeWidth: 3, stroke: '#6366f1' },
            markerEnd: { type: MarkerType.ArrowClosed, color: '#6366f1' }
        }));

        return getLayoutedElements(rawNodes, rawEdges);
    }, [data]);

    const [nodes, setNodes, onNodesChange] = useNodesState(layoutedData.nodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedData.edges);

    useEffect(() => {
        setNodes(layoutedData.nodes);
        setEdges(layoutedData.edges);
    }, [layoutedData, setNodes, setEdges]);

    const toggleFullscreen = () => setIsFullscreen(!isFullscreen);

    const exportFlowchart = useCallback((format: 'png' | 'svg') => {
        if (!flowchartRef.current) return;
        
        import('html-to-image').then((htmlToImage) => {
            const elem = flowchartRef.current?.querySelector('.react-flow__viewport') as HTMLElement;
            if (!elem) return;

            const options = {
                backgroundColor: '#ffffff',
                pixelRatio: 2,
            };

            const exportPromise = format === 'png'
                ? htmlToImage.toPng(elem, options)
                : htmlToImage.toSvg(elem, options);

            exportPromise.then((dataUrl) => {
                const a = document.createElement('a');
                a.setAttribute('download', `flowchart.${format}`);
                a.setAttribute('href', dataUrl);
                a.click();
            }).catch(e => console.error(`Flowchart ${format.toUpperCase()} export failed:`, e));
        });
    }, []);

    const FlowchartHeader = ({ isFull }: { isFull?: boolean }) => (
        <div className={`p-6 px-8 flex items-center justify-between border-b border-slate-100 ${isFull ? 'bg-white/60' : 'bg-white/40'}`}>
            <div className="flex items-center gap-4">
                <div className="p-2.5 rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-100">
                    <GitBranch size={20} />
                </div>
                <div>
                    <h2 className={`font-black tracking-tight ${isFull ? 'text-2xl text-slate-900' : 'text-sm text-slate-700'}`}>
                        {isFull ? 'Logic Architecture' : 'LOGIC FLOWCHART'}
                    </h2>
                    {isFull && <p className="text-xs font-bold uppercase tracking-widest text-indigo-500 opacity-80">Process Engine</p>}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={() => exportFlowchart('png')}
                    className={`p-2 rounded-xl transition-all active:scale-95 ${isFull ? 'bg-white hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border border-slate-100 shadow-sm' : 'opacity-0 group-hover:opacity-100 bg-white/80 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border border-white'}`}
                    title="Export PNG"
                >
                    <Download size={16} />
                </button>
                <button
                    onClick={toggleFullscreen}
                    className={`p-2 rounded-xl transition-all active:scale-95 ${isFull ? 'bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 border border-slate-100 shadow-sm' : 'opacity-0 group-hover:opacity-100 bg-white/80 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 border border-white'}`}
                    title={isFull ? "Close" : "Fullscreen"}
                >
                    {isFull ? <X size={24} /> : <Maximize2 size={16} />}
                </button>
            </div>
        </div>
    );

    const FlowchartMainContent = (
        <div className="flex-1 relative bg-white/50" ref={flowchartRef}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                fitView
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
            >
                <Background variant={'dots' as any} gap={20} />
                <Controls />
            </ReactFlow>
        </div>
    );

    if (isFullscreen) {
        return createPortal(
            <div
                className="fixed inset-0 z-[99999] bg-slate-950/70 backdrop-blur-2xl flex items-center justify-center p-4 md:p-10 animate-fade-in"
                onClick={(e) => { if (e.target === e.currentTarget) toggleFullscreen(); }}
            >
                <div className="glass-panel rounded-[3.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.4)] border-white/40 overflow-hidden flex flex-col w-full h-full bg-white/95 backdrop-blur-md max-w-7xl animate-scale-in">
                    <FlowchartHeader isFull />
                    {FlowchartMainContent}
                </div>
            </div>,
            document.body
        );
    }

    return (
        <div className="flowchart-node-rendered h-[500px] w-full glass-panel rounded-[3rem] shadow-xl border-white/40 overflow-hidden bg-white/60 backdrop-blur-xl relative group flex flex-col">
            <FlowchartHeader />
            {FlowchartMainContent}
        </div>
    );
};

export const FlowchartRenderer = (props: any) => (
    <ReactFlowProvider>
        <FlowchartInner {...props} />
    </ReactFlowProvider>
);

const GridVariant = {
    Dots: 'dots' as any,
    Lines: 'lines' as any,
    Cross: 'cross' as any,
};

// --- HELPER TO RENDER MERMAID SVG TO BASE64 PNG FOR PPTX ---
export const renderMermaidToPNG = async (mermaidCode: string): Promise<string | null> => {
    try {
        const id = 'mermaid-export-' + Math.random().toString(36).substring(2, 9);
        mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose' });

        // Fix common AI hallucinations in Mermaid syntax before rendering
        const sanitizedCode = extractMermaid(mermaidCode);
        if (!sanitizedCode) return null;

        const { svg } = await mermaid.render(id, sanitizedCode);

        // Extract true dimensions from viewBox to size the canvas perfectly
        let w = 800; // fallback width
        let h = 400; // fallback height
        let finalSvg = svg;
        const viewBoxMatch = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
        if (viewBoxMatch) {
            w = parseFloat(viewBoxMatch[1]);
            h = parseFloat(viewBoxMatch[2]);
            if (!svg.includes('width=')) {
                finalSvg = finalSvg.replace('<svg ', `<svg width="${w}" height="${h}" `);
            } else {
                finalSvg = finalSvg.replace(/width="[^"]+"/, `width="${w}"`).replace(/height="[^"]+"/, `height="${h}"`);
            }
        }

        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                // Render at 2x resolution based on actual SVG extracted dimensions
                const targetW = viewBoxMatch ? w : img.width;
                const targetH = viewBoxMatch ? h : img.height;
                canvas.width = targetW * 1.2;
                canvas.height = targetH * 1.2;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.fillStyle = 'white';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.scale(1.2, 1.2);
                    // Draw original image sized to our canvas bounds
                    ctx.drawImage(img, 0, 0, targetW, targetH);
                    resolve(canvas.toDataURL('image/png', 1.0));
                } else {
                    resolve(null);
                }
            };
            img.onerror = () => {
                console.error("Failed to load SVG into Image");
                resolve(null);
            };
            const encodedSvg = btoa(unescape(encodeURIComponent(finalSvg)));
            img.src = `data:image/svg+xml;base64,${encodedSvg}`;
        });
    } catch (e) {
        console.error("Mermaid PNG render failed:", e);
        return null;
    }
};

// --- UNIFIED DEFAULT EXPORT FOR ASTRA & OTHERS ---
export default function VisualRenderer({ content }: { content: string }) {
    if (!content) return null;

    if (content.includes('```mermaid')) {
        const code = extractMermaid(content);
        return <Mermaid chart={code} />;
    }

    if (content.includes('```json') || content.includes('```graph') || content.includes('```flowchart')) {
        const jsonStr = extractJSON(content);
        try {
            const data = JSON.parse(jsonStr);
            if (data.steps && data.connections) {
                return <FlowchartRenderer data={data} />;
            }
            return <GraphRenderer data={data} />;
        } catch (e) {
            return <div className="text-rose-500 text-xs text-center p-4">Invalid Visual Data</div>;
        }
    }

    return null;
}
