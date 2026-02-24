import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { X } from 'lucide-react';
import { addWeeks, addMonths, parseISO, isBefore, isEqual, format } from 'date-fns';

interface Evento {
    id: string;
    title: string;
    date: string;
    start_time: string;
    end_time: string;
}

interface EventModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    selectedDate: Date;
    eventToEdit?: Evento | null;
}

type RecurrenceType = 'none' | 'weekly' | 'monthly';

export default function EventModal({ isOpen, onClose, onSuccess, selectedDate, eventToEdit }: EventModalProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [title, setTitle] = useState('');
    const [date, setDate] = useState(selectedDate.toISOString().split('T')[0]);
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('10:00');

    const [recurrence, setRecurrence] = useState<RecurrenceType>('none');
    const [repeatUntil, setRepeatUntil] = useState('');

    useEffect(() => {
        if (isOpen) {
            setError(null);
            if (eventToEdit) {
                setTitle(eventToEdit.title);
                setDate(eventToEdit.date);
                setStartTime(eventToEdit.start_time);
                setEndTime(eventToEdit.end_time);
                setRecurrence('none');
                setRepeatUntil('');
            } else {
                setTitle('');
                setDate(selectedDate.toISOString().split('T')[0]);
                setStartTime('09:00');
                setEndTime('10:00');
                setRecurrence('none');
                setRepeatUntil('');
            }
        }
    }, [isOpen, eventToEdit, selectedDate]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        if (startTime >= endTime) {
            setError('La hora de inicio debe ser anterior a la hora de fin.');
            setLoading(false);
            return;
        }

        if (recurrence !== 'none' && !repeatUntil) {
            setError('Debes especificar hasta qué fecha se repetirá el evento.');
            setLoading(false);
            return;
        }

        const { data: userData } = await supabase.auth.getUser();

        if (eventToEdit) {
            // Update existing event
            const { error: dbError } = await supabase.from('eventos').update({
                title,
                date,
                start_time: startTime,
                end_time: endTime,
            }).eq('id', eventToEdit.id);

            if (dbError) {
                if (dbError.message.includes('No disponible') || dbError.message.includes('solapamiento')) {
                    setError('No disponible: El nuevo horario choca con otro evento existente.');
                } else {
                    setError('Error al modificar el evento: ' + dbError.message);
                }
            } else {
                onSuccess();
                onClose();
            }
        } else {
            // Insert new event(s)
            const eventsToInsert = [];
            let currentDate = parseISO(date);
            const endDate = recurrence !== 'none' ? parseISO(repeatUntil) : currentDate;

            if (isBefore(endDate, currentDate)) {
                setError('La fecha de fin de repetición debe ser posterior a la fecha del evento.');
                setLoading(false);
                return;
            }

            // Always push the first event
            eventsToInsert.push({
                title,
                date: format(currentDate, 'yyyy-MM-dd'),
                start_time: startTime,
                end_time: endTime,
                user_id: userData.user?.id,
            });

            if (recurrence === 'weekly') {
                let nextDate = addWeeks(currentDate, 1);
                while (isBefore(nextDate, endDate) || isEqual(nextDate, endDate)) {
                    eventsToInsert.push({
                        title,
                        date: format(nextDate, 'yyyy-MM-dd'),
                        start_time: startTime,
                        end_time: endTime,
                        user_id: userData.user?.id,
                    });
                    nextDate = addWeeks(nextDate, 1);
                }
            } else if (recurrence === 'monthly') {
                let nextDate = addMonths(currentDate, 1);
                while (isBefore(nextDate, endDate) || isEqual(nextDate, endDate)) {
                    eventsToInsert.push({
                        title,
                        date: format(nextDate, 'yyyy-MM-dd'),
                        start_time: startTime,
                        end_time: endTime,
                        user_id: userData.user?.id,
                    });
                    nextDate = addMonths(nextDate, 1);
                }
            }

            const { error: dbError } = await supabase.from('eventos').insert(eventsToInsert);

            if (dbError) {
                if (dbError.message.includes('No disponible') || dbError.message.includes('solapamiento')) {
                    setError('No disponible: Al menos uno de los eventos generados choca en horario.');
                } else {
                    setError('Error al guardar el evento: ' + dbError.message);
                }
            } else {
                onSuccess();
                onClose();
            }
        }

        setLoading(false);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm transition-opacity">
            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-700">
                <div className="flex justify-between items-center px-6 py-4 border-b border-slate-100 dark:border-slate-700">
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Nuevo Evento</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Título del Evento</label>
                        <input
                            type="text"
                            required
                            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-state-blue-500 focus:border-transparent transition-shadow text-sm"
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            placeholder="Ej. Taller de Arte"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Fecha</label>
                        <input
                            type="date"
                            required
                            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-state-blue-500 focus:border-transparent transition-shadow text-sm"
                            value={date}
                            onChange={e => setDate(e.target.value)}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Hora Inicio</label>
                            <input
                                type="time"
                                required
                                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-state-blue-500 focus:border-transparent transition-shadow text-sm"
                                value={startTime}
                                onChange={e => setStartTime(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Hora Fin</label>
                            <input
                                type="time"
                                required
                                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-state-blue-500 focus:border-transparent transition-shadow text-sm"
                                value={endTime}
                                onChange={e => setEndTime(e.target.value)}
                            />
                        </div>
                    </div>

                    {!eventToEdit && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-700">
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Repetición</label>
                            <select
                                value={recurrence}
                                onChange={e => setRecurrence(e.target.value as RecurrenceType)}
                                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-state-blue-500 focus:border-transparent transition-shadow text-sm"
                            >
                                <option value="none">No se repite</option>
                                <option value="weekly">Semanalmente</option>
                                <option value="monthly">Mensualmente</option>
                            </select>
                        </div>
                    )}

                    {!eventToEdit && recurrence !== 'none' && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Repetir hasta</label>
                            <input
                                type="date"
                                required
                                min={date}
                                className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-state-blue-500 focus:border-transparent transition-shadow text-sm"
                                value={repeatUntil}
                                onChange={e => setRepeatUntil(e.target.value)}
                            />
                        </div>
                    )}

                    {error && (
                        <div className="p-3 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-md text-sm border border-red-100 dark:border-red-900/50">
                            {error}
                        </div>
                    )}

                    <div className="pt-4 flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-md hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-sm font-medium"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-2 bg-state-blue-900 dark:bg-state-blue-700 text-white rounded-md hover:bg-state-blue-800 dark:hover:bg-state-blue-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-state-blue-500 dark:focus:ring-offset-slate-800 transition-colors text-sm font-medium disabled:opacity-50"
                        >
                            {loading ? 'Guardando...' : (eventToEdit ? 'Actualizar Evento' : 'Guardar Evento')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
