
import Link from "next/link";
import {
    ArrowLeft,
    ArrowUpRight,
    MessageSquareText,
    Send,
} from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { SiteFooter } from "@/components/SiteFooter";

export default function ContactPage() {
    return (
        <main className="cx-page-shell">
            <div className="cx-page-wrap">

                <header className="cx-page-topbar">
                    <Link href="/" className="cx-back-link">
                        <ArrowLeft size={15} aria-hidden="true" />
                        Back to ContestX
                    </Link>

                    <span className="cx-eyebrow">
                        CONTESTX / CONTACT
                    </span>
                </header>

                {/* Contact hero + form */}
                <section
                    className="cx-contact-hero"
                    aria-labelledby="contact-title"
                >
                    {/* Left column */}
                    <div className="cx-contact-content">

                        <div className="cx-contact-heading">
                            <span className="cx-kicker">
                                <MessageSquareText size={14} />
                                OPEN CHANNEL
                            </span>

                            <h1 id="contact-title">
                                Good products
                                <br />
                                start with
                                <br />
                                <span>good conversations.</span>
                            </h1>

                            <p>
                                Found something broken? Have an idea that could
                                make contest tracking better? Send it our way.
                            </p>
                        </div>

                    </div>

                    {/* Right column */}
                    <div className="cx-contact-form-panel">
                        <div className="cx-contact-form-header">
                            <div>
                                <span className="cx-card-index">
                                    01 / MESSAGE
                                </span>
                            </div>

                        </div>

                        <div className="cx-contact-form-card">
                            <ContactForm />
                        </div>

                        <p className="cx-contact-form-footnote">
                            Your feedback helps us make ContestX better.
                        </p>
                    </div>
                </section>

                <SiteFooter />
            </div>
        </main>
    );
}
