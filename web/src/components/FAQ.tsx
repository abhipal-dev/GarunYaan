'use client';

import { useState } from 'react';
import { ArrowUpRight, Plus, Search, X } from 'lucide-react';

const questions = [
  [
    'Tracking',
    'Can the driver stop tracking?',
    'Yes. Drivers use Start duty and End duty in Beacon to control recording. Ending a session stops new fixes. Earlier positions can remain in route history.',
  ],
  [
    'Tracking',
    'What can I review after a trip?',
    'Select a vehicle to see its stored GPS points and time range. Accounts with report access can also see an approximate distance calculated between fixes.',
  ],
  [
    'Setup',
    'Which phone should I use?',
    'Use an Android phone with GPS, a data connection and enough battery for the shift. Pair it with the vehicle before departure and keep it powered on during duty.',
  ],
  [
    'Setup',
    'Do I need a GPS device?',
    'Beacon uses the GPS on an Android phone. The phone needs power, location permissions and an internet connection for live updates.',
  ],
  [
    'Tracking',
    'What happens when coverage drops?',
    'The phone saves positions locally and syncs them later. Check the last fix time before relying on a position.',
  ],
  [
    'Access',
    'Who can see my fleet?',
    'Your fleet account, its assigned administrator and the platform owner have access within their roles.',
  ],
  [
    'Setup',
    'Can I replace a driver’s phone?',
    'Yes. Open Tracker Management, revoke the old phone and pair the replacement using a fresh code.',
  ],
  [
    'Access',
    'How do I add more vehicles?',
    'Check available licenses in your workspace. Contact your administrator when the allocation is full.',
  ],
];

export function FAQ() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState('All');
  const [open, setOpen] = useState(questions[0][1]);
  const results = questions.filter(([group, q, a]) =>
    (topic === 'All' || topic === group) &&
    (q + ' ' + a).toLowerCase().includes(query.trim().toLowerCase())
  );
  const expanded = results.some(([, q]) => q === open) ? open : open && results[0]?.[1];
  return (
    <section id="faq" className="wrap story faq-layout">
      <div>
        <div className="eyebrow">FAQ</div>
        <h2>Common questions</h2>
        <label className="faq-search">
          <Search size={18} />
          <input type="search" aria-label="Search questions and answers" placeholder="Search topics or keywords"
            value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <div role="group" aria-label="Filter questions" className="faq-topics">
          {['All','Setup','Tracking','Access'].map(group => (
            <button type="button" key={group} aria-pressed={topic === group}
              onClick={() => {setTopic(group); setOpen(questions[0][1])}}>{group}</button>
          ))}
        </div>
        <a href="#contact">Ask another question <ArrowUpRight size={17}/></a>
      </div>
      <div className="faq-list">
        <span className="sr-only" role="status">{results.length} matching questions</span>
        {results.map((item) => {
          const [, q, a] = item;
          const id = 'answer-' + questions.indexOf(item);
          const shown = expanded === q;
          return (
            <div className="faq-item" key={q} data-open={shown}>
              <h3>
                <button type="button" aria-expanded={shown} aria-controls={id}
                  onClick={() => setOpen(shown ? '' : q)}>
                  {q}<Plus size={18} aria-hidden="true"/>
                </button>
              </h3>
              <div id={id} hidden={!shown}><p>{a}</p></div>
            </div>
          );
        })}
        {!results.length && <div className="faq-empty">
          <strong>No questions match your search.</strong>
          <button type="button" onClick={() => {setQuery(''); setTopic('All')}}>
            <X size={16}/> Clear search and filters
          </button>
        </div>}
      </div>
    </section>
  );
}
