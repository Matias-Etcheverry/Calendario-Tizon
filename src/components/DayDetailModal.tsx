import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { X, Trash2, Edit2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Evento {
    id: string;
    title: string;
    date: string;
    start_time: string;
    end_time: string;
}

interface DayDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    date: Date | null;
    events: Evento[];
    onSuccess: () => void;
    onEditEvent: (event: Evento) => void;
}

export default function DayDetailModal({ isOpen, onClose, date, events, onSuccess, onEditEvent }: DayDetailModalProps) {
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [localEvents, setLocalEvents] = useState<Evento[]>([]);

    useEffect(() => {
        setLocalEvents(events);
    }, [events, isOpen]);

    if (!isOpen || !date) return null;

    const handleDelete = async (eventId: string) => {
        if (!window.confirm('¿Estás seguro de que deseas eliminar este evento?')) return;

        setDeletingId(eventId);
        setError(null);

        const { error: dbError } = await supabase
            .from('eventos')
            .delete()
            .eq('id', eventId);

        if (dbError) {
            setError('Error al eliminar el evento: ' + dbError.message);
        } else {
            // Instant update in the UI without waiting for Calendar refetch
            setLocalEvents(prev => prev.filter(e => e.id !== eventId));
            onSuccess();
        }
        setDeletingId(null);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-opacity">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-700 max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white capitalize">
                        Eventos del {format(date, "d 'de' MMMM", { locale: es })}
                    </h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 stylish-scrollbar">
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-md text-sm border border-red-100 dark:border-red-900/50">
                            {error}
                        </div>
                    )}

                    {localEvents.length === 0 ? (
                        <p className="text-slate-500 dark:text-slate-400 text-center py-8">
                            No hay eventos agendados para este día.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {localEvents.map(event => (
                                <div key={event.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm gap-4">
                                    <div>
                                        <h4 className="font-semibold text-slate-900 dark:text-white">{event.title}</h4>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-1">
                                            <span className="font-medium">{event.start_time.substring(0, 5)} - {event.end_time.substring(0, 5)}</span>
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 self-end sm:self-auto">
                                        <button
                                            onClick={() => {
                                                onClose();
                                                onEditEvent(event);
                                            }}
                                            disabled={deletingId === event.id}
                                            className="p-2 text-state-blue-600 hover:text-state-blue-800 dark:text-state-blue-400 dark:hover:text-state-blue-300 hover:bg-state-blue-50 dark:hover:bg-state-blue-900/30 rounded-md transition-colors disabled:opacity-50"
                                            title="Modificar"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(event.id)}
                                            disabled={deletingId === event.id}
                                            className="p-2 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors disabled:opacity-50"
                                            title="Eliminar"
                                        >
                                            {deletingId === event.id ? (
                                                <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <Trash2 className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
