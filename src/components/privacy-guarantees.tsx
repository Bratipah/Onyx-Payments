export function PrivacyGuarantees() {
  const guarantees = [
    {
      title: 'No One Sees Your Amount',
      description: 'Whether you send $5 or $5,000, the network knows a payment happened but never the amount. Your financial details stay private.',
      emoji: '🔐',
    },
    {
      title: 'Payments Can\'t Be Linked',
      description: 'Each payment gets a unique private address. Even if you receive money 100 times, nobody can tell they\'re all going to you.',
      emoji: '🔀',
    },
    {
      title: 'Complete Control',
      description: 'Your funds can\'t be frozen, seized, or traced. Once sent, they\'re yours alone. Withdraw anytime, no questions asked.',
      emoji: '✋',
    },
  ]

  return (
    <>
    <section className="mb-16 py-12 border-t border-border">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {guarantees.map((guarantee, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-border/50 p-6 hover:border-border-glow transition-colors"
          >
            <div className="text-3xl mb-3">{guarantee.emoji}</div>
            <h3 className="text-base font-bold text-text-primary mb-2">
              {guarantee.title}
            </h3>
            <p className="text-text-secondary text-xs leading-relaxed">
              {guarantee.description}
            </p>
          </div>
        ))}
      </div>
    </section>

     {/* PROBLEM */}
     <section id="problem" className="mx-auto max-w-6xl px-6 py-24">
     <h2 className="font-display text-3xl italic text-paper">
       The industry isn't broken. The rails underneath it are.
     </h2>
     <div className="rule my-10" />
     <div className="grid gap-10 md:grid-cols-3">
       <div>
         <p className="mb-3 font-mono text-xs uppercase tracking-wider text-seal">01 — Debanking</p>
         <p className="text-sm leading-relaxed text-veil-light">
           Banks and processors close legal adult businesses over vague "reputational risk."
           Stripe and PayPal ban the category outright and freeze funds on detection —
           sometimes for six months. It pushed OnlyFans to the edge of shutting down entirely
           in 2021, over nothing more than what its bank decided it didn't want to be seen
           near.
         </p>
       </div>
       <div>
         <p className="mb-3 font-mono text-xs uppercase tracking-wider text-seal">02 — The verifier honeypot</p>
         <p className="text-sm leading-relaxed text-veil-light">
           Thirty-plus U.S. states now have their own, often conflicting, age-verification
           laws. Complying means collecting IDs and passports — creating a single point of
           failure where one breach permanently exposes everyone who ever verified. A
           birthdate doesn't rotate like a password.
         </p>
       </div>
       <div>
         <p className="mb-3 font-mono text-xs uppercase tracking-wider text-seal">03 — Broken telephone</p>
         <p className="text-sm leading-relaxed text-veil-light">
           Card networks write vague rules on "objectionable" content. Each layer down the
           chain — regulator, processor, moderation model — interprets them more
           conservatively than the last, until legal content gets banned for lack of nuance.
         </p>
       </div>
     </div>
   </section>

   {/* HOW IT WORKS */}
   <section id="how" className="mx-auto max-w-6xl px-6 py-24">
     <h2 className="font-display text-3xl italic text-paper">Three proofs, no documents.</h2>
     <div className="rule my-10" />
     <div className="grid gap-10 md:grid-cols-3">
       <div>
         <p className="mb-3 font-mono text-xs text-veil-light">age verification</p>
         <p className="text-paper">
           An ID is read once, locally, on the user's own device. A proof of "18 or older"
           gets generated there. The platform verifies the proof — it never sees, stores, or
           becomes liable for the document itself.
         </p>
       </div>
       <div>
         <p className="mb-3 font-mono text-xs text-veil-light">shielded payment</p>
         <p className="text-paper">
           Transactions settle on Midnight. The ledger confirms a payment moved between two
           verified accounts — not what it was for. There's no "adult content" line item for a
           bank to react to.
         </p>
       </div>
       <div>
         <p className="mb-3 font-mono text-xs text-veil-light">programmable disclosure</p>
         <p className="text-paper">
           Midnight isn't a fully anonymous rail. A creator can hand a tax authority a
           cryptographic viewing key into their own history — full compliance, without making
           anything public by default.
         </p>
       </div>
     </div>
   </section>
   </>
  )
}
