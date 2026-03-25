import { useState, useEffect } from 'react'
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { supabase } from '../lib/supabaseClient'
import { motion } from 'framer-motion'

function SortableItem(props) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: props.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 1000 : 1
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="touch-none bg-card p-4 mb-2 border-2 border-primary shadow-[4px_4px_0px_0px_currentColor] cursor-grab active:cursor-grabbing font-bold uppercase text-sm flex justify-between items-center group hover:-translate-y-1 hover:translate-x-1 hover:shadow-[6px_6px_0px_0px_currentColor] transition-all">
            <span className="truncate mr-4 pointer-events-none select-none">{props.event.description}</span>
            <span className="text-[10px] bg-primary text-primary-foreground px-1 py-0.5 pointer-events-none select-none opacity-0 group-hover:opacity-100 transition-opacity">DRAG</span>
        </div>
    );
}

export default function Timeline() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [checked, setChecked] = useState(false);
    const [score, setScore] = useState(null);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        fetchEvents();
    }, []);

    const fetchEvents = async () => {
        setLoading(true);
        setChecked(false);
        setScore(null);
        try {
            // Fetch 5 random events
            const { data, error } = await supabase.from('historical_events').select('*').limit(50); // Get a batch then shuffle locally
            if (error) throw error;

            // Fisher-Yates shuffle per distribuzione uniforme
            const shuffled = [...data];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            const selected = shuffled.slice(0, 5);
            setItems(selected);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            setItems((items) => {
                const oldIndex = items.findIndex(i => i.id === active.id);
                const newIndex = items.findIndex(i => i.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
        }
    };

    const checkOrder = () => {
        let correctCount = 0;
        // Check if sorted by year ascending
        // Actually we just check relative order or absolute? 
        // "Timeline" implies chronological.

        // We compare current order with sorted version
        const sorted = [...items].sort((a, b) => a.year - b.year);

        // Simple check: is the current item in the same position as it would be if sorted?
        const isPerfect = JSON.stringify(items.map(i => i.id)) === JSON.stringify(sorted.map(i => i.id));

        if (isPerfect) {
            setScore("PERFECT! +100");
        } else {
            setScore("WRONG ORDER");
        }
        setChecked(true);
    };

    if (loading) return <div className="text-center font-mono animate-pulse mt-20">LOADING TIMELINE...</div>;

    return (
        <div className="py-6 min-h-[80vh] flex flex-col">
            <div className="mb-6 flex justify-between items-end border-b-4 border-primary pb-4">
                <h2 className="text-4xl font-black uppercase leading-none tracking-tighter">Timeline</h2>
                <button onClick={fetchEvents} className="text-xs uppercase font-bold underline">Reshuffle</button>
            </div>

            <div className="flex-grow">
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={items.map(i => i.id)}
                        strategy={verticalListSortingStrategy}
                    >
                        {items.map((event) => (
                            <div key={event.id} className="relative">
                                <SortableItem id={event.id} event={event} />
                                {checked && (
                                    <div className="text-right text-xs font-mono font-bold">
                                        {event.year}
                                    </div>
                                )}
                            </div>
                        ))}
                    </SortableContext>
                </DndContext>
            </div>

            <div className="mt-8 text-center sticky bottom-4 z-50">
                {!checked ? (
                    <button onClick={checkOrder} className="trap-btn w-full text-xl bg-primary text-primary-foreground border-primary hover:bg-background hover:text-primary transition-colors">
                        VERIFY ORDER
                    </button>
                ) : (
                    <div className="space-y-4">
                        <div className="text-4xl font-black">{score}</div>
                        <button onClick={fetchEvents} className="trap-btn w-full">NEXT ROUND</button>
                    </div>
                )}
            </div>
        </div>
    );
}
