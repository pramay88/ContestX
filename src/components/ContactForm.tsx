
'use client';

import { useState } from 'react';
import { Send, ChevronDown, MessageSquareText } from 'lucide-react';

type ContactType = 'feedback' | 'question' | 'testimonial';

const CONTACT_TYPES: { value: ContactType; label: string; description: string }[] = [
    {
        value: 'feedback',
        label: 'Feedback',
        description: 'Share suggestions or improvements',
    },
    {
        value: 'question',
        label: 'Question',
        description: 'Ask us something',
    },
    {
        value: 'testimonial',
        label: 'Testimonial',
        description: 'Share your experience',
    },
];

export function ContactForm() {
    const [type, setType] = useState<ContactType>('feedback');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');

    const [status, setStatus] = useState<
        'idle' | 'saving' | 'success' | 'error'
    >('idle');

    const [error, setError] = useState('');

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        setStatus('saving');
        setError('');

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    type,
                    name,
                    email,
                    subject,
                    message,
                }),
            });

            const data = (await response.json()) as { error?: string };

            if (!response.ok) {
                throw new Error(data.error || 'Failed to submit the form.');
            }

            setStatus('success');
            setName('');
            setEmail('');
            setSubject('');
            setMessage('');
            setType('feedback');
        } catch (submitError) {
            setStatus('error');
            setError(
                submitError instanceof Error
                    ? submitError.message
                    : 'Failed to submit the form.'
            );
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="cx-form"
        >
            {/* Contact type */}
            <div className="cx-form-field">
                <div className="cx-form-label-row">
                    <label htmlFor="contact-type" className="cx-form-label">
                        Message type
                    </label>

                    <span className="cx-form-optional">OPTIONAL</span>
                </div>

                <div className="cx-form-select-wrapper">
                    <MessageSquareText
                        size={16}
                        className="cx-form-select-icon"
                        aria-hidden="true"
                    />

                    <select
                        id="contact-type"
                        name="type"
                        value={type}
                        onChange={(event) =>
                            setType(event.target.value as ContactType)
                        }
                        className="cx-form-input cx-form-select"
                    >
                        {CONTACT_TYPES.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        size={15}
                        className="cx-form-select-chevron"
                        aria-hidden="true"
                    />
                </div>

                <p className="cx-form-hint">
                    {CONTACT_TYPES.find((option) => option.value === type)?.description}
                </p>
            </div>

            {/* Name and email */}
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="cx-form-field">
                    <label htmlFor="contact-name" className="cx-form-label">
                        Name <span className="cx-form-required">*</span>
                    </label>

                    <input
                        id="contact-name"
                        name="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        autoComplete="name"
                        maxLength={100}
                        className="cx-form-input"
                        placeholder="Your name"
                    />
                </div>

                <div className="cx-form-field">
                    <label htmlFor="contact-email" className="cx-form-label">
                        Email
                    </label>

                    <input
                        id="contact-email"
                        name="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        className="cx-form-input"
                        placeholder="you@example.com"
                    />
                </div>
            </div>

            {/* Subject */}
            <div className="cx-form-field">
                <label htmlFor="contact-subject" className="cx-form-label">
                    Subject <span className="cx-form-required">*</span>
                </label>

                <input
                    id="contact-subject"
                    name="subject"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    required
                    maxLength={150}
                    className="cx-form-input"
                    placeholder="What would you like to share?"
                />
            </div>

            {/* Message */}
            <div className="cx-form-field">
                <label htmlFor="contact-message" className="cx-form-label">
                    Message <span className="cx-form-required">*</span>
                </label>

                <textarea
                    id="contact-message"
                    name="message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    required
                    minLength={10}
                    maxLength={5000}
                    rows={6}
                    className="cx-form-input cx-form-textarea"
                    placeholder="Write your message here..."
                />

                <div className="cx-form-character-count">
                    {message.length}/5000
                </div>
            </div>

            {/* Success */}
            {status === 'success' && (
                <div
                    role="status"
                    aria-live="polite"
                    className="cx-form-alert cx-form-success"
                >
                    <span className="cx-form-alert-dot" />
                    Thanks! Your message was submitted successfully.
                </div>
            )}

            {/* Error */}
            {status === 'error' && (
                <div
                    role="alert"
                    className="cx-form-alert cx-form-error"
                >
                    {error}
                </div>
            )}

            {/* Submit */}
            <button
                type="submit"
                disabled={status === 'saving'}
                className="cx-form-submit"
            >
                {status === 'saving' ? (
                    <>
                        <span className="cx-form-spinner" />
                        Sending...
                    </>
                ) : (
                    <>
                        Send message
                        <Send size={15} />
                    </>
                )}
            </button>
        </form>
    );
}
