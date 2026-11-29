/* PharmOfCourse mobile app: demo data, local state, the lean quiz engine and per-screen rendering.
   Each page sets <body data-page="…">. State lives in this browser's local storage only.
   URL presets (see config/project.js) switch screen states without touching saved progress. */
(() => {
'use strict';

/* Course content ported from the PharmOfCourse web prototype (learning.js, student.js, session.js).
 Original prototype exercises: clinical review is required before publication. */
const day1Bank = [
  ['Affinity', 'Which term describes how tightly a drug binds to its receptor?', ['Efficacy', 'Affinity', 'Maximal response', 'Intrinsic activity'], 1, 'Affinity describes binding; efficacy describes the response after binding.'],
  ['Affinity', 'In a simple receptor-binding model, which Kd indicates tighter binding?', ['100 nM', '50 nM', '10 nM', '1 nM'], 3, 'A lower dissociation constant indicates greater affinity in this binding model.'],
  ['Efficacy', 'A drug binds a receptor. Which property describes its ability to activate a response?', ['Efficacy', 'Affinity', 'Drug concentration', 'Binding time'], 0, 'Efficacy concerns receptor activation and the resulting response, rather than binding alone.'],
  ['Agonists', 'In the same experimental system, a drug produces a lower maximum response than a full agonist. It is a:', ['Neutral antagonist', 'Full agonist', 'Partial agonist', 'Competitive antagonist'], 2, 'A partial agonist has a lower maximal response than a full agonist in the same system.'],
  ['Antagonists', 'A neutral antagonist binds a receptor. What intrinsic efficacy does it have?', ['Maximum efficacy', 'Zero efficacy', 'Partial efficacy', 'Greater efficacy than a full agonist'], 1, 'A neutral antagonist can occupy the receptor without activating it.'],
  ['Competitive antagonism', 'A reversible competitive antagonist shifts an agonist’s concentration–response curve right. What happens to Emax?', ['It always doubles', 'It falls to zero', 'It becomes the Kd', 'It is unchanged'], 3, 'With reversible competitive antagonism, more agonist can restore the maximum response.'],
  ['Competitive antagonism', 'How can reversible competitive antagonism be overcome in a concentration–response experiment?', ['Increase the agonist concentration', 'Remove all receptors', 'Decrease the agonist concentration', 'Change the definition of efficacy'], 0, 'Agonist and antagonist compete for binding. Increasing agonist concentration can overcome this effect.'],
  ['Non-competitive antagonism', 'Which observation fits the simplified non-competitive antagonism model in your snapshot?', ['A higher maximum response', 'No receptor binding by any drug', 'A reduced maximum response', 'A lower Kd for every agonist'], 2, 'In this model, the maximum response is reduced and is not restored by adding more agonist.'],
  ['Agonists', 'In the same experimental system, which drug can produce the full maximum response?', ['A neutral antagonist', 'A full agonist', 'Every drug with high affinity', 'A partial agonist by definition'], 1, 'Full agonism describes the maximum response in a particular experimental system.'],
  ['Putting it together', 'Does high receptor affinity alone establish that a drug is a full agonist?', ['Yes, affinity and efficacy are identical', 'Yes, if the drug binds long enough', 'Yes, for all receptors', 'No, efficacy must also be considered'], 3, 'Strong binding alone does not determine the response. Binding and activation are distinct properties.'],
];
const foundationDays = {
  2: [
    ['Absorption', 'Absorption describes movement from an administration site into what?', ['Systemic circulation', 'A receptor binding pocket', 'An excretion container', 'A drug package'], 'Absorption moves a drug into the circulation.'],
    ['Distribution', 'Movement of a drug between blood and tissues is called:', ['Distribution', 'Excretion', 'Receptor activation', 'Drug synthesis'], 'Distribution describes transfer between blood and tissues.'],
    ['Bioavailability', 'Which route has 100% bioavailability by definition?', ['Intravenous', 'Oral', 'Rectal', 'Transdermal'], 'An intravenous dose enters systemic circulation directly.'],
    ['First pass', 'Presystemic metabolism can reduce which property of an oral drug?', ['Bioavailability', 'Tablet mass before swallowing', 'Receptor number', 'Administered dose'], 'Metabolism before systemic entry can reduce the fraction reaching circulation.'],
    ['Half-life', 'After one elimination half-life, what fraction remains under first-order conditions?', ['One half', 'One quarter', 'Three quarters', 'None'], 'One half-life reduces the amount by 50%.'],
    ['Half-life', 'An amount starts at 80 mg. With first-order elimination and no further doses, how much remains after two half-lives?', ['20 mg', '40 mg', '60 mg', '10 mg'], '80 becomes 40 after one half-life and 20 after two.'],
    ['Clearance', 'Which unit is suitable for clearance?', ['L/hour', 'mg', 'hours', 'mg/L'], 'Clearance is a volume of plasma cleared per unit time.'],
    ['Distribution volume', 'Apparent volume of distribution equals amount in the body divided by:', ['Plasma concentration', 'Half-life', 'Oral dose frequency', 'Receptor affinity'], 'Vd relates the amount in the body to its plasma concentration.'],
    ['Elimination', 'Which organ commonly excretes drugs or metabolites into urine?', ['Kidney', 'Spleen', 'Thyroid', 'Pancreas'], 'Renal excretion removes many drugs and metabolites.'],
    ['Kinetics', 'In first-order elimination, what is removed per unit time?', ['A constant fraction', 'Every remaining molecule', 'A constant number of tablets', 'A fixed fraction of receptors'], 'The elimination rate is proportional to the amount present.'],
  ],
  3: [
    ['Divisions', 'Which pair forms the two main autonomic divisions?', ['Sympathetic and parasympathetic', 'Sensory and skeletal', 'Cortical and spinal', 'Central and muscular'], 'Both divisions help regulate involuntary functions.'],
    ['Signaling', 'Autonomic preganglionic neurons release:', ['Acetylcholine', 'Insulin', 'Histamine', 'Cortisol'], 'Acetylcholine carries the preganglionic signal in both divisions.'],
    ['Ganglia', 'Which receptor receives acetylcholine in autonomic ganglia?', ['Nicotinic neuronal', 'Beta-1', 'Alpha-1', 'Muscarinic M2 only'], 'Neuronal nicotinic receptors mediate ganglionic transmission.'],
    ['Parasympathetic', 'Most parasympathetic postganglionic neurons release:', ['Acetylcholine', 'Norepinephrine', 'Cortisol', 'Glucagon'], 'Parasympathetic postganglionic signaling is cholinergic.'],
    ['Sympathetic', 'Most sympathetic postganglionic neurons release:', ['Norepinephrine', 'Acetylcholine', 'Melatonin', 'GABA'], 'Most sympathetic effector signaling uses norepinephrine; exceptions exist.'],
    ['Beta-1', 'Beta-1 stimulation in the heart generally causes:', ['Increased heart rate', 'Complete receptor blockade', 'Reduced contractility', 'Stopped impulse formation'], 'Cardiac beta-1 stimulation increases rate and contractile force.'],
    ['Beta-2', 'Beta-2 stimulation in airway smooth muscle generally causes:', ['Relaxation', 'Contraction', 'Acetylcholinesterase inhibition', 'Nicotinic blockade'], 'Relaxation of airway smooth muscle produces bronchodilation.'],
    ['Alpha-1', 'Alpha-1 stimulation in many blood vessels generally causes:', ['Vasoconstriction', 'Bronchodilation', 'Reduced vascular tone', 'Insulin release'], 'Alpha-1 activation contracts vascular smooth muscle.'],
    ['Receptors', 'Which pair are acetylcholine receptor families?', ['Nicotinic and muscarinic', 'Alpha and beta only', 'Dopamine and serotonin', 'Insulin and glucagon'], 'Acetylcholine activates nicotinic and muscarinic receptors.'],
    ['Terminology', 'A sympathomimetic drug mimics which division?', ['Sympathetic', 'Parasympathetic only', 'Somatic only', 'Sensory only'], 'Sympathomimetic means mimicking sympathetic activity.'],
  ],
  4: [
    ['Agonism', 'A direct cholinergic agonist acts by:', ['Activating a cholinergic receptor', 'Blocking all acetylcholine receptors', 'Destroying acetylcholine', 'Blocking catecholamine synthesis'], 'Direct agonists activate the receptor itself.'],
    ['Indirect action', 'An acetylcholinesterase inhibitor increases signaling by:', ['Reducing acetylcholine breakdown', 'Blocking acetylcholine release completely', 'Destroying muscarinic receptors', 'Removing choline from blood'], 'Less enzymatic breakdown makes acetylcholine available longer.'],
    ['Enzymes', 'Which enzyme normally breaks down acetylcholine at cholinergic synapses?', ['Acetylcholinesterase', 'HMG-CoA reductase', 'Angiotensin-converting enzyme', 'Cyclooxygenase'], 'Acetylcholinesterase terminates acetylcholine signaling.'],
    ['Effects', 'Muscarinic stimulation of salivary glands generally:', ['Increases secretion', 'Stops secretion', 'Blocks all gland receptors', 'Has only a skeletal muscle effect'], 'Muscarinic activation promotes salivation.'],
    ['Eye', 'Muscarinic stimulation of the pupil sphincter generally produces:', ['Miosis', 'Mydriasis', 'Beta blockade', 'Loss of all iris muscle'], 'Miosis means pupil constriction.'],
    ['Heart', 'Cardiac muscarinic stimulation generally:', ['Slows heart rate', 'Increases heart rate through beta-1', 'Blocks acetylcholine synthesis', 'Raises receptor affinity for all drugs'], 'Cardiac muscarinic activation slows pacemaker activity.'],
    ['Gut', 'Muscarinic stimulation generally has which gastrointestinal effect?', ['Increased motility', 'Complete cessation of motility', 'No smooth muscle action', 'Reduced secretion in every gland'], 'Parasympathetic muscarinic activity supports digestion and motility.'],
    ['Receptor type', 'A nicotinic acetylcholine receptor is a:', ['Ligand-gated ion channel', 'Steroid nuclear receptor', 'Transport protein for glucose', 'Drug-metabolizing enzyme'], 'Nicotinic receptors open an ion channel when activated.'],
    ['Comparison', 'Which action is opposite to direct muscarinic agonism?', ['Muscarinic receptor blockade', 'Muscarinic receptor activation', 'Increased acetylcholine availability', 'Reduced acetylcholine breakdown'], 'An antagonist prevents receptor activation by the agonist.'],
    ['Selectivity', 'Does cholinergic always mean muscarinic only?', ['No, nicotinic signaling is also cholinergic', 'Yes, acetylcholine has one receptor type', 'Yes, nicotinic receptors bind only epinephrine', 'No, it means beta-1 only'], 'Cholinergic signaling includes both receptor families.'],
  ],
  5: [
    ['Antagonism', 'An adrenergic antagonist generally:', ['Blocks adrenergic receptor activation', 'Always activates beta receptors', 'Directly produces acetylcholine', 'Inhibits all drug absorption'], 'Antagonists reduce activation of their target adrenergic receptors.'],
    ['Alpha-1', 'Blocking vascular alpha-1 receptors tends to:', ['Reduce vascular smooth muscle contraction', 'Increase alpha-1 activation', 'Activate nicotinic receptors', 'Increase receptor efficacy'], 'Alpha-1 blockade reduces vasoconstrictor signaling.'],
    ['Beta-1', 'Blocking cardiac beta-1 receptors generally:', ['Reduces heart rate', 'Increases beta-1 stimulation', 'Directly activates muscarinic receptors', 'Increases all sympathetic effects'], 'Beta-1 blockade reduces sympathetic stimulation of the heart.'],
    ['Selectivity', 'A beta-1 selective blocker preferentially targets:', ['Beta-1 receptors', 'Alpha-1 receptors', 'Nicotinic receptors', 'All receptors equally'], 'Selectivity describes a preference, not absolute exclusivity.'],
    ['Nonselective blockade', 'A nonselective beta blocker blocks:', ['Beta-1 and beta-2 receptors', 'Only alpha-1 receptors', 'Only muscarinic receptors', 'Only nicotinic receptors'], 'Nonselective beta blockade includes beta-1 and beta-2.'],
    ['Airways', 'Why can beta-2 blockade affect breathing?', ['It opposes bronchodilator signaling', 'It always activates airway beta-2 receptors', 'It eliminates all mucus', 'It increases oxygen in the air'], 'Blocking beta-2 can oppose airway smooth muscle relaxation.'],
    ['Recognition', 'Metoprolol is commonly classified as a:', ['Beta-1 selective blocker', 'Muscarinic agonist', 'Nicotinic agonist', 'Alpha-1 agonist'], 'Metoprolol preferentially blocks beta-1 receptors.'],
    ['Recognition', 'Propranolol is commonly classified as a:', ['Nonselective beta blocker', 'Selective muscarinic agonist', 'ACE inhibitor', 'Beta-2 agonist'], 'Propranolol blocks both beta-1 and beta-2 receptors.'],
    ['Comparison', 'Which action opposes an adrenergic antagonist at its target receptor?', ['Agonist activation of that receptor', 'Competitive blockade of that receptor', 'Reduced agonist binding', 'Preventing receptor activation'], 'Agonists activate receptors; antagonists oppose activation.'],
    ['Terminology', 'Does receptor selectivity mean no other receptor can ever be affected?', ['No, selectivity is relative', 'Yes, at every concentration', 'Yes, for every patient', 'Yes, regardless of dose'], 'Selectivity is a relative preference and can vary with concentration.'],
  ],
  6: [
    ['Mass', 'How many milligrams are in 1 gram?', ['1000 mg', '100 mg', '10 mg', '0.001 mg'], 'Multiply grams by 1000 to obtain milligrams.'],
    ['Mass', 'Convert 250 micrograms to milligrams.', ['0.25 mg', '2.5 mg', '25 mg', '250 mg'], 'Divide micrograms by 1000: 250 / 1000 = 0.25 mg.'],
    ['Volume', 'Convert 0.5 L to milliliters.', ['500 mL', '50 mL', '5 mL', '5000 mL'], '0.5 × 1000 = 500 mL.'],
    ['Concentration', 'A practice solution contains 200 mg in 10 mL. What is its concentration?', ['20 mg/mL', '2 mg/mL', '2000 mg/mL', '0.05 mg/mL'], 'Concentration = 200 mg / 10 mL = 20 mg/mL.'],
    ['Volume calculation', 'At 25 mg/mL, what volume contains 100 mg in this arithmetic exercise?', ['4 mL', '0.25 mL', '25 mL', '2500 mL'], 'Volume = 100 mg / 25 mg/mL = 4 mL.'],
    ['Amount calculation', 'A practice solution is 5 mg/mL. How much is in 6 mL?', ['30 mg', '1.2 mg', '11 mg', '0.83 mg'], 'Amount = 5 mg/mL × 6 mL = 30 mg.'],
    ['Percent', 'A 1% weight/volume solution contains:', ['1 g per 100 mL', '1 mg per liter', '1 g per mL', '100 g per mL'], 'Percent weight/volume is grams per 100 mL of solution.'],
    ['Rate', 'For a math exercise, 120 mL is delivered evenly over 2 hours. What is the rate?', ['60 mL/hour', '240 mL/hour', '120 mL/hour', '2 mL/hour'], 'Rate = volume / time = 120 / 2 = 60 mL/hour.'],
    ['Units', 'Which expression gives a volume in mL?', ['mg divided by mg/mL', 'mg multiplied by mg/mL', 'mg added to mL', 'mL divided by mL'], 'The mass units cancel, leaving mL.'],
    ['Safety', 'Which notation clearly represents one half milligram?', ['0.5 mg', '.5 mg', '5.0 mg', '50 mg'], 'A leading zero helps prevent a decimal from being overlooked.'],
  ],
};
const foundationSessions = [
  ['Basic receptors', ['Receptor affinity and efficacy', 'Competitive antagonism', 'Noncompetitive antagonism']],
  ['Pharmacokinetics I', ['Absorption and distribution', 'Metabolism and elimination', 'Key pharmacokinetic terms']],
  ['Autonomic nervous system', ['Autonomic pathways', 'Receptor families', 'Core terminology']],
  ['Cholinergic agonists', ['Drug-class overview', 'Mechanisms to review', 'Connecting drugs and receptors']],
  ['Adrenergic antagonists', ['Drug-class overview', 'Receptor selectivity', 'Connecting drugs and receptors']],
  ['Calculations review', ['Units and conversions', 'Setting up a calculation', 'Checking your work']],
  ['Week 1 quiz & reflection', ['Revisit this week’s topics', 'Review your study notes', 'Identify concepts to revisit']],
  ['Receptor review', ['Receptor terminology', 'Agonists and antagonists', 'Connections from Week 1']],
  ['Pharmacokinetics II', ['Revisit pharmacokinetic terms', 'Connect core concepts', 'Review worked examples']],
  ['Autonomic review', ['Autonomic pathways', 'Receptor families', 'Connections across drug classes']],
  ['Cholinergic antagonists', ['Drug-class overview', 'Mechanisms to review', 'Connections to earlier topics']],
  ['Adrenergic agonists', ['Drug-class overview', 'Receptor selectivity', 'Connections to earlier topics']],
  ['Calculation practice', ['Units and conversions', 'Worked examples', 'Checking your approach']],
  ['Week 2 quiz & reflection', ['Revisit this week’s topics', 'Review your study notes', 'Connect Weeks 1 and 2']],
];
const foundationDescriptions = [
  'Review affinity, efficacy, and the different forms of receptor antagonism.',
  'Revisit absorption, distribution, metabolism, and elimination in one focused review.',
  'Connect autonomic pathways with their receptor families and key terminology.',
  'Review the drug class, its mechanisms, and the links between drugs and receptors.',
  'Explore receptor selectivity and the connections across this drug class.',
  'Practise units, conversions, and a clear approach to setting up calculations.',
  'Bring the week together. Revisit your notes and identify what needs another look.',
  'Return to agonists, antagonists, and the receptor concepts from your first week.',
  'Connect pharmacokinetic concepts and revisit worked examples.',
  'Review the links between autonomic pathways, receptors, and drug classes.',
  'Build on earlier topics with a focused look at this drug class and its mechanisms.',
  'Revisit receptor selectivity and connect this drug class to what came before.',
  'Work through conversions and examples, then check your calculation approach.',
  'Connect both weeks of learning and revisit the notes you have made along the way.',
];
const drugs = [
  ['ACE inhibitors · Lisinopril', 'Lisinopril', 'ACE inhibitor', 'High blood pressure', 'Reduces formation of substances that constrict blood vessels.', 'a692051'],
  ['ARBs · Losartan', 'Losartan', 'Angiotensin II receptor blocker', 'High blood pressure', 'Blocks angiotensin II effects on blood vessels.', 'a695008'],
  ['Statins · Atorvastatin', 'Atorvastatin', 'HMG-CoA reductase inhibitor', 'Lowering cholesterol', 'Reduces cholesterol production.', 'a600045'],
  ['Biguanides · Metformin', 'Metformin', 'Biguanide', 'Type 2 diabetes', 'Reduces liver glucose production and improves the response to insulin.', 'a696005'],
  ['Acid suppression · Omeprazole', 'Omeprazole', 'Proton-pump inhibitor', 'Gastroesophageal reflux disease', 'Reduces stomach acid production.', 'a693050'],
  ['Bronchodilators · Albuterol', 'Albuterol', 'Bronchodilator', 'Wheezing associated with asthma', 'Relaxes airway muscles to help air flow.', 'a607004'],
];

const day1Concepts = [
  ['Affinity', 'How tightly a drug binds its receptor.', 'Measured by Kd — lower Kd, tighter binding. Affinity says nothing about response.', 'link-simple-regular'],
  ['Efficacy', 'The size of the response once bound.', 'Distinguishes full and partial agonists. Antagonists have efficacy of zero.', 'lightning-regular'],
  ['Competitive antagonism', 'Surmountable with more agonist.', 'Shifts the dose–response curve right; Emax is unchanged.', 'arrows-left-right-regular'],
  ['Non-competitive antagonism', 'Lowers the maximal response.', 'Extra agonist will not restore Emax.', 'prohibit-regular'],
];
const day1References = [
  ['Lecture notes', 'Principles of Pharmacology', 'Your receptor theory slides and course notes.'],
  ['Textbook', 'Katzung · Basic & Clinical Pharmacology', 'Receptor theory and pharmacodynamics.'],
  ['Textbook', 'Lippincott Illustrated Reviews', 'Review the relevant pharmacology material alongside your course notes.'],
];
const checkpointBank = [
  ['Affinity', 'A lower Kd generally indicates:', ['Tighter binding', 'Greater efficacy', 'Faster elimination', 'Lower potency'], 'A lower dissociation constant means the drug binds its receptor more tightly.'],
  ['Efficacy', 'Which drug has zero intrinsic efficacy?', ['A neutral antagonist', 'A full agonist', 'A partial agonist', 'An inverse agonist'], 'A neutral antagonist occupies the receptor without activating it.'],
  ['Pharmacokinetics', 'Which route has 100% bioavailability by definition?', ['Intravenous', 'Oral', 'Sublingual', 'Topical'], 'An intravenous dose enters systemic circulation directly.'],
  ['Half-life', 'After two half-lives, what fraction of a dose remains (first-order)?', ['One quarter', 'One half', 'One eighth', 'None'], 'Each half-life halves the amount: ½ then ¼.'],
  ['Autonomic', 'Preganglionic autonomic neurons release:', ['Acetylcholine', 'Norepinephrine', 'Dopamine', 'Histamine'], 'Acetylcholine carries the preganglionic signal in both divisions.'],
];

/* ---------- Courses ---------- */
const toQuestions = rows => rows.map(([topic, question, options, a, b], i) => typeof a === 'number'
  ? { id: i + 1, topic, question, options, answer: a, explanation: b }
  : { id: i + 1, topic, question, options, answer: 0, explanation: a });
const foundationBanks = { 1: toQuestions(day1Bank) };
for (const [day, rows] of Object.entries(foundationDays)) foundationBanks[day] = toQuestions(rows);
foundationBanks[7] = [foundationBanks[1][0], foundationBanks[1][5], foundationBanks[2][4], foundationBanks[2][6], foundationBanks[3][1], foundationBanks[3][6], foundationBanks[4][1], foundationBanks[5][4], foundationBanks[6][1], foundationBanks[6][4]].map((q, i) => ({ ...q, id: i + 1 }));
const drugBank = day => Array.from({ length: 5 }, (_, i) => drugs[(day - 1 + i) % 6]).flatMap((d, i) => [
  { id: i * 2 + 1, topic: d[1], question: `Which class does ${d[1]} belong to?`, options: [d[2], ...drugs.filter(x => x !== d).slice(0, 3).map(x => x[2])], answer: 0, explanation: `${d[1]} is a ${d[2].toLowerCase()}. ${d[4]}` },
  { id: i * 2 + 2, topic: d[1], question: `Which mechanism matches ${d[1]}?`, options: [d[4], ...drugs.filter(x => x !== d).slice(0, 3).map(x => x[4])], answer: 0, explanation: `${d[4]} One use reviewed here is ${d[3].toLowerCase()}.` },
]);
const drugDescriptions = [...drugs.map(d => `Connect names, classes and mechanisms. Today’s focus: ${d[0]}.`), 'Connect names, classes and mechanisms. Today’s focus: Week 1 · Drug-class review.'];
const COURSES = {
  foundations: {
    id: 'foundations', title: 'Foundational knowledge', short: 'Foundations', tagline: 'Build your core knowledge.', icon: 'stack-duotone', art: 'course-foundations-white.jpg',
    days: foundationSessions.map(([title, topics], i) => ({ day: i + 1, title, topics, description: foundationDescriptions[i] })),
    bank: day => foundationBanks[day] || [],
  },
  drugs: {
    id: 'drugs', title: 'Top drugs', short: 'Top drugs', tagline: 'Know key drug classes.', icon: 'pill-duotone', art: 'course-drugs-white.jpg',
    days: [...drugs.map(d => [d[0], ['Generic name & class', 'Common use', 'Mechanism & recall']]), ['Week 1 · Drug-class review', ['Match names to classes', 'Connect uses and mechanisms', 'Recall across six drugs']]].map(([title, topics], i) => ({ day: i + 1, title, topics, description: drugDescriptions[i] })),
    bank: day => day >= 1 && day <= 7 ? drugBank(day) : [],
  },
  calculations: {
    id: 'calculations', title: 'Calculations', short: 'Calculations', tagline: 'Practice pharmacy calculations.', icon: 'calculator-duotone', art: 'course-calculations-white.jpg',
    days: [], bank: () => [], comingSoon: true,
  },
};
const PLANS = [
  { id: 'monthly', title: 'Monthly', option: 'Monthly', badge: '1 month', price: 64, every: 'every month', per: 'month' },
  { id: 'quarterly', title: '3-month', option: 'Every 3 months', badge: '3 months', price: 160, every: 'every 3 months', per: '3 months' },
  { id: 'half', title: '6-month', option: 'Every 6 months', badge: '6 months', price: 275, every: 'every 6 months', per: '6 months' },
  { id: 'yearly', title: 'Annual', option: 'Annual', badge: 'Annual', price: 375, every: 'every year', per: 'year' },
];
const PREP = { school: 'In pharmacy school', graduated: 'Graduated & preparing', retake: 'Preparing to retake', other: 'Another stage', '': 'Not specified' };
const SCHOOL = { name: 'Example School of Pharmacy', cohort: 'Class of 2027 · NAPLEX cohort', contact: 'program-team@example.edu', pacing: 'One new week opens every 7 days' };
const PASS = 80;

/* ---------- Helpers ---------- */
const P = window.Nav.params;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const icon = (name, cls = 'icon') => `<svg class="${cls} ph-icon" aria-hidden="true" focusable="false" viewBox="0 0 256 256">${(window.PHOSPHOR || {})[name] || ''}</svg>`;
const href = (name, query) => esc(window.Nav.route(name, query));
const art = file => esc(window.Nav.asset('../assets/course/' + file));
const first = name => String(name || '').trim().split(/\s+/)[0] || 'there';
const initials = name => String(name || '').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase() || 'S';
const fmtDate = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const DAY = 86400000;

/* ---------- State (browser local storage only) ---------- */
const KEY = 'pharmofcourse-app-v1';
const baseState = () => ({
  user: { name: 'Alex Morgan', email: 'alex.morgan@example.edu', prep: '', plan: 'monthly', school: false, faceId: true, renews: true },
  course: 'foundations', attempts: [], drafts: {}, notes: [], payment: true,
  billing: { name: 'Alex Morgan', email: 'alex.morgan@example.edu', street: '', city: '', postal: '', country: 'United States' },
  notif: { reminder: true, time: '19:00', days: [1, 2, 3, 4, 5], school: true, summary: false },
  responded: false, checkpoint: null, signup: {},
});
// Builds a finished attempt with a given number of correct answers (fixtures only).
const fixtureAttempt = (course, day, correct, daysAgo = 1) => {
  const bank = COURSES[course].bank(day);
  const answers = bank.map((q, i) => i < correct ? q.answer : (q.answer + 1) % 4);
  const finishedAt = Date.now() - daysAgo * DAY;
  return { id: `${course}-${day}-${finishedAt}`, course, day, answers, mode: day % 2 ? 'untimed' : 'timed', minutes: 15, startedAt: finishedAt - 13 * 60000 - day * 17000, finishedAt };
};
const FIXTURES = {
  fresh: () => baseState(),
  progress: () => ({ ...baseState(), attempts: [fixtureAttempt('foundations', 1, 6, 3), fixtureAttempt('foundations', 1, 9, 2)], drafts: { foundations: { course: 'foundations', day: 2, answers: [0, 0, 0], choice: null, mode: 'untimed', minutes: 15, startedAt: Date.now() - 6 * 60000, timerStartedAt: null } },
    notes: [{ id: 'n1', course: 'foundations', day: 1, text: 'Lower Kd = tighter binding. Affinity ≠ efficacy — a strong binder can still be an antagonist.', files: [{ name: 'receptor-curves.png', type: 'image/png', size: 182000, data: '' }], at: Date.now() - 2 * DAY }, { id: 'n2', course: 'foundations', day: 1, text: 'Competitive: curve shifts right, Emax unchanged. Non-competitive: Emax drops.', files: [], at: Date.now() - 2 * DAY }] }),
  week: () => ({ ...baseState(), attempts: [1, 2, 3, 4, 5, 6, 7].map(d => fixtureAttempt('foundations', d, d === 3 ? 8 : 9, 8 - d)) }),
  school: () => ({ ...FIXTURES.progress(), user: { ...baseState().user, school: true, plan: 'school' } }),
};
const preset = P.get('demo');
const ephemeral = Boolean(preset && FIXTURES[preset]);
const load = () => {
  if (ephemeral) return FIXTURES[preset]();
  try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.user && saved.drafts) return { ...baseState(), ...saved }; } catch (_) {}
  return baseState();
};
const state = load();
let storageOk = true;
const save = () => { if (ephemeral || window.Nav.still) return true; // Presets and canvas previews never overwrite saved progress.
  try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch (_) { storageOk = false; } return storageOk; };
const resetDemo = () => { try { localStorage.removeItem(KEY); } catch (_) {} Object.assign(state, baseState()); };

/* ---------- Learning model ---------- */
const bankFor = (course, day) => COURSES[course].bank(day);
const scoreOf = a => { const bank = bankFor(a.course, a.day); return bank.length ? Math.round(a.answers.reduce((n, v, i) => n + (bank[i] && v === bank[i].answer ? 1 : 0), 0) / bank.length * 100) : 0; };
const correctOf = a => Math.round(scoreOf(a) / 10);
const attemptsFor = (course, day) => state.attempts.filter(a => a.course === course && (day == null || a.day === day));
const complete = (course, day) => attemptsFor(course, day).some(a => scoreOf(a) >= PASS);
const best = (course, day) => Math.max(0, ...attemptsFor(course, day).map(scoreOf));
const latest = (course, day) => attemptsFor(course, day).at(-1);
const totalDays = course => COURSES[course].days.length;
const currentDay = course => { let d = 1; while (d < totalDays(course) && complete(course, d)) d++; return d; };
const unlocked = (course, day) => day === 1 || complete(course, day - 1);
const hasQuiz = (course, day) => bankFor(course, day).length === 10;
const completedCount = course => COURSES[course].days.filter(d => complete(course, d.day)).length;
const draftOf = course => state.drafts[course] || null;
const workingWeek = course => Math.ceil(currentDay(course) / 7);
// A day's snapshot is open within the current working week; later weeks show titles only.
const canPreview = (course, day) => Math.ceil(day / 7) <= workingWeek(course);
const status = (course, day) => complete(course, day) ? 'Completed'
  : draftOf(course)?.day === day ? 'In progress'
  : latest(course, day) ? 'Try again'
  : !canPreview(course, day) ? 'Snapshot locked'
  : unlocked(course, day) ? (hasQuiz(course, day) ? 'Ready to begin' : 'Quiz coming soon') : 'Quiz locked';
const started = () => ['foundations', 'drugs'].filter(id => attemptsFor(id).length || draftOf(id));
const average = list => list.length ? Math.round(list.reduce((n, a) => n + scoreOf(a), 0) / list.length) : null;
const elapsed = a => { const s = Math.max(0, Math.round((a.finishedAt - (a.timerStartedAt || a.startedAt)) / 1000)); return a.mode === 'timed' ? Math.min(s, a.minutes * 60) : s; };
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
// Deterministic option order so the correct answer is not always first.
const order = (q, day) => { const shift = (q.id * 3 + day) % 4; return [0, 1, 2, 3].map(i => (i + shift) % 4); };
const courseParam = () => COURSES[P.get('course')] && !COURSES[P.get('course')].comingSoon ? P.get('course') : (state.course || 'foundations');

/* ---------- Shared chrome ---------- */
const shared = () => {
  $$('[data-initials]').forEach(el => { el.textContent = initials(state.user.name); });
  $$('[data-first-name]').forEach(el => { el.textContent = first(state.user.name); });
  $$('[data-user-name]').forEach(el => { el.textContent = state.user.name; });
  $$('[data-user-email]').forEach(el => { el.textContent = state.user.email; });
  const count = state.notes.length;
  $$('[data-notes-count]').forEach(el => { el.textContent = count; el.hidden = !count; });
  if (P.get('net') === 'offline') $$('[data-offline]').forEach(el => { el.hidden = false; });
  const sheet = P.get('sheet') && document.getElementById(P.get('sheet') + '-sheet');
  if (sheet && sheet.showModal && !sheet.open) sheet.showModal();
};
const toast = message => window.Toast && window.Toast.show(message);
const fmtStamp = ts => new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(ts));
const kb = size => `${Math.max(1, Math.round(size / 1024))} KB`;
// One dialog for "this week isn't open yet", shared by Home and Curriculum.
const weekLockDialog = week => {
  const dialog = $('#week-sheet'); if (!dialog) return;
  $('#week-sheet-title').textContent = `Week ${week} isn’t open yet.`;
  $('#week-sheet-text').textContent = `Complete Week ${week - 1} to access this content. You can still explore the upcoming session titles in your curriculum.`;
  dialog.showModal();
};
// Attempt history rows: shared by the session page and Progress.
const historyList = list => `<ol class="history">${list.map(a => {
  const c = COURSES[a.course]; const pass = scoreOf(a) >= PASS;
  return `<li><a class="history__row" href="${href('result', { attempt: a.id })}"><span class="history__icon" data-pass="${pass}">${icon(pass ? 'check-regular' : 'arrow-counter-clockwise-regular')}</span><span class="history__title"><strong>${esc(c.days[a.day - 1].title)}</strong><small>Day ${a.day} · ${esc(fmtStamp(a.finishedAt))} · ${a.mode === 'timed' ? 'Timed' : 'Untimed'}</small></span><span class="history__score"><strong class="tabular">${scoreOf(a)}%</strong><small>${pass ? 'Passed' : 'Needs review'}</small></span><span class="history__link">Review${icon('arrow-up-right-regular')}</span></a></li>`;
}).join('')}</ol>`;
const fileChip = (f, opts = {}) => {
  const img = /^image\//.test(f.type);
  const body = `${icon(img ? 'image-regular' : 'file-text-regular')}<span class="file-chip__name">${esc(f.name)}</span><span class="file-chip__meta">${kb(f.size)}${opts.remove ? '' : ' · Download'}</span>`;
  if (opts.remove) return `<span class="file-chip">${body}<button class="file-chip__remove" type="button" data-remove-file="${opts.index}" aria-label="Remove ${esc(f.name)}">${icon('x-regular')}</button></span>`;
  return f.data ? `<a class="file-chip" href="${esc(f.data)}" download="${esc(f.name)}">${body}${icon('download-simple-regular')}</a>` : `<span class="file-chip">${body}${icon('download-simple-regular')}</span>`;
};

/* ---------- Session cards (Home plan) ---------- */
const cardAction = (course, day) => {
  const s = status(course, day);
  if (s === 'Completed') return ['Review session', 'arrow-up-right-regular'];
  if (s === 'In progress') return ['Resume session', 'arrow-right-regular'];
  if (day === currentDay(course) && s !== 'Snapshot locked') return ['Start here', 'arrow-right-regular'];
  return ['View topics', 'arrow-up-right-regular'];
};
const stateLine = (course, day) => {
  const s = status(course, day);
  if (s === 'Completed') return `<span class="badge" data-palette="primary-solid">${icon('check-circle-fill')}Completed · ${best(course, day)}%</span>`;
  if (s === 'Snapshot locked') return `<span class="session-state">${icon('lock-simple-regular')}Snapshot locked</span>`;
  if (s === 'Quiz locked') return `<span class="session-state">${icon('lock-simple-regular')}Quiz locked</span>`;
  if (s === 'Quiz coming soon') return `<span class="session-state">${icon('clock-regular')}Quiz coming soon</span>`;
  return `<span class="session-state">${esc(s)}</span>`;
};
const sessionCard = (course, d) => {
  const s = status(course, d.day);
  const current = d.day === currentDay(course) && s !== 'Completed' && s !== 'Snapshot locked';
  const [label, ic] = cardAction(course, d.day);
  const locked = s === 'Snapshot locked';
  const action = locked
    ? `<button class="button--link session-card__link" type="button" data-week-lock="${Math.ceil(d.day / 7)}" aria-label="View topics: Day ${d.day}, ${esc(d.title)}">View topics${icon(ic)}</button>`
    : `<a class="${current ? 'button' : 'button--link session-card__link'}" href="${href('session', { course, day: d.day })}" aria-label="${esc(label)}: Day ${d.day}, ${esc(d.title)}">${esc(label)}${icon(ic)}</a>`;
  return `<li><article class="session-card${current ? ' is-current' : ''}${s === 'Completed' ? ' is-done' : ''}" aria-labelledby="sc-${course}-${d.day}">
    <div class="session-card__top"><span class="badge" data-palette="${current ? 'secondary' : s === 'Completed' ? 'primary' : 'tertiary'}">Day ${d.day}</span>${stateLine(course, d.day)}</div>
    <h3 id="sc-${course}-${d.day}">${esc(d.title)}</h3>
    <p class="session-card__text">${locked ? 'Complete the current week to access this session.' : esc(d.description)}</p>
    <div class="session-card__foot"><span class="session-card__meta">${icon('book-open-regular')}${d.topics.length} focus areas</span>${action}</div>
  </article></li>`;
};

/* ---------- Home ---------- */
const renderHome = () => {
  const begun = started();
  const course = COURSES[P.get('course')] && !COURSES[P.get('course')].comingSoon ? P.get('course') : (begun.length === 1 ? begun[0] : state.course || 'foundations');
  state.course = course;
  const c = COURSES[course];
  const day = currentDay(course);
  const d = c.days[day - 1];
  const week = Math.ceil(day / 7);
  const draft = draftOf(course);
  const last = latest(course, day);
  const allDone = complete(course, day);
  $('#home-greeting').innerHTML = begun.length ? `Keep going, ${esc(first(state.user.name))}.` : `Hey, welcome ${esc(first(state.user.name))}`;

  $('#home-paths').innerHTML = Object.values(COURSES).map(x => {
    const done = x.comingSoon ? 0 : completedCount(x.id);
    const active = begun.includes(x.id);
    return `<li><a class="path-card${active ? ' is-active' : ''}" href="${href('curriculum', { path: x.id })}"><img src="${art(x.art)}" alt="" width="320" height="320"><span class="path-card__body"><span class="path-card__title">${esc(x.title)}</span><span class="path-card__meta">${x.comingSoon ? 'Coming soon' : `${done} of ${totalDays(x.id)} sessions completed`}</span>${active ? `<progress max="${totalDays(x.id)}" value="${done}" aria-label="${esc(x.title)} progress">${done}</progress>` : ''}</span>${icon('arrow-right-regular')}</a></li>`;
  }).join('');
  const paths = $('#home-paths'); const dots = $('#path-dots');
  dots.innerHTML = Object.keys(COURSES).map((_, i) => `<span${i === 0 ? ' data-active' : ''}></span>`).join('');
  paths.onscroll = () => { const i = Math.round(paths.scrollLeft / (paths.firstElementChild.offsetWidth + 12)); $$('span', dots).forEach((s, k) => s.toggleAttribute('data-active', k === i)); };

  const showSwitch = begun.length !== 1;
  $('#home-switch').hidden = !showSwitch;
  $('#home-course').innerHTML = ['foundations', 'drugs'].map(id => `<a class="chip" href="${href('home', { course: id })}"${id === course ? ' aria-current="page"' : ''}>${icon(COURSES[id].icon)}${esc(COURSES[id].title)}</a>`).join('');

  const cta = draft ? 'Resume session' : allDone ? 'Review session' : last && scoreOf(last) < PASS ? 'Review & try again' : 'Open your next session';
  const meta = hasQuiz(course, day) ? `<span>${icon('clock-regular')}About 20 minutes</span><span>${icon('list-checks-regular')}10 questions</span>` : `<span>${icon('book-open-regular')}${d.topics.length} focus areas</span><span>${icon('clock-regular')}Quiz coming soon</span>`;
  $('#home-today').innerHTML = `<p class="today__kicker">${icon(c.icon.replace('-duotone', '-regular'))}${esc(c.title)}<span class="today__divider" aria-hidden="true"></span>Day ${draft ? draft.day : day}</p>
    <h2 id="today-title" class="today__title">${esc((draft ? c.days[draft.day - 1] : d).title)}</h2><p class="today__text">${esc((draft ? c.days[draft.day - 1] : d).description)}</p>
    <p class="today__meta">${meta}</p>
    <a class="button" data-palette="secondary" href="${href('session', { course, day: draft ? draft.day : day })}">${esc(cta)}${icon('arrow-right-regular')}</a>`;

  const weekDays = c.days.slice((week - 1) * 7, week * 7);
  const doneInWeek = weekDays.filter(x => complete(course, x.day)).length;
  const left = weekDays.length - doneInWeek;
  const note = draft ? 'Your quiz is saved. Resume when you’re ready.' : !left ? 'This week is complete. Keep your knowledge fresh with a review.' : `${left} ${left === 1 ? 'session' : 'sessions'} left in this week. Move at your own pace.`;
  // Compact weekly card: title and link share the top row; count, track, week caption and note follow tightly.
  $('#home-progress').innerHTML = `<div class="week-card__head"><h2 id="progress-title" class="text-md">Your weekly progress</h2><a class="button--link" href="${href('progress')}">View progress${icon('arrow-right-regular')}</a></div>
    <p class="week-count"><strong>${doneInWeek}</strong><span>/ ${weekDays.length}</span><span class="week-count__label">sessions completed</span></p>
    <div class="progress" role="progressbar" aria-label="Week ${week} completion" aria-valuemin="0" aria-valuemax="${weekDays.length}" aria-valuenow="${doneInWeek}" aria-valuetext="${doneInWeek} of ${weekDays.length} sessions completed">${weekDays.map(x => `<span${complete(course, x.day) ? ' data-done' : ''}></span>`).join('')}</div>
    <p class="week-card__meta"><span>Week ${week} · ${esc(c.title)}</span></p>
    <p class="small week-note">${icon('trend-up-regular')}${note}</p>`;

  const school = $('#home-school');
  school.hidden = !state.user.school;
  if (state.user.school) school.innerHTML = `<a class="school-strip" href="${href('school')}"><span class="tile-icon" aria-hidden="true">${icon('buildings-duotone')}</span><span class="grow"><span class="school-strip__title">From your school</span><span class="small muted">${state.responded ? '2 updates · You’re all caught up' : '1 request needs your response'}</span></span>${state.responded ? '' : '<span class="badge" data-status="warning">Action</span>'}${icon('caret-right-regular')}</a>`;

  const weeks = Math.ceil(totalDays(course) / 7);
  const selected = Math.min(Number(P.get('week')) || week, weeks);
  $('#home-plan-title').textContent = `${c.title} Weekly planning`;
  const select = $('#week-select');
  select.innerHTML = Array.from({ length: weeks }, (_, i) => `<option value="${i + 1}"${i + 1 === selected ? ' selected' : ''}>Week ${i + 1}</option>`).join('');
  const drawPlan = w => {
    $('#home-plan').innerHTML = c.days.slice((w - 1) * 7, w * 7).map(x => sessionCard(course, x)).join('');
    $('#home-plan').setAttribute('aria-label', `Week ${w} study sessions`);
    $('#plan-wrap').toggleAttribute('data-collapsed', P.get('plan') !== 'all');
  };
  drawPlan(selected);
  select.onchange = () => drawPlan(Number(select.value));
  $('#plan-see-all').onclick = () => { $('#plan-wrap').removeAttribute('data-collapsed'); $('#home-plan li:nth-child(4) a, #home-plan li:nth-child(4) button')?.focus(); };
  $('#home-plan').addEventListener('click', e => { const b = e.target.closest('[data-week-lock]'); if (b) weekLockDialog(Number(b.dataset.weekLock)); });
  save();
};

/* ---------- Curriculum ---------- */
const renderCurriculum = () => {
  const path = ['foundations', 'drugs', 'calculations'].includes(P.get('path')) ? P.get('path') : 'all';
  const openWeek = Number(P.get('week')) || 1;
  $('#path-chips').innerHTML = [['all', 'All paths', 'squares-four-duotone'], ['foundations', 'Foundational knowledge', 'stack-duotone'], ['drugs', 'Top drugs', 'pill-duotone'], ['calculations', 'Calculations', 'calculator-duotone']]
    .map(([id, label, ic]) => `<a class="chip" href="${href('curriculum', id === 'all' ? {} : { path: id })}"${id === path ? ' aria-current="page"' : ''}>${icon(ic)}${label}</a>`).join('');
  const list = path === 'all' ? Object.values(COURSES) : [COURSES[path]];
  $('#curriculum-list').innerHTML = list.map(c => {
    const head = `<header class="course-head"><img src="${art(c.art)}" alt="" width="320" height="320"><div class="grow"><h2>${esc(c.title)}</h2><p class="small muted">${esc(c.tagline)}</p>${c.id === 'foundations' ? '<span class="badge course-head__badge" data-palette="secondary">2-week preview</span>' : ''}</div></header>`;
    if (c.comingSoon) return `<section class="course" aria-label="${esc(c.title)}">${head}<div class="surface empty" data-treatment="outline">${icon('lock-simple-duotone')}<h3>Sessions coming soon</h3><p>Weeks and sessions for this path haven’t been added yet.</p></div></section>`;
    const weeks = Math.ceil(c.days.length / 7);
    return `<section class="course" aria-label="${esc(c.title)}">${head}${Array.from({ length: weeks }, (_, w) => {
      const days = c.days.slice(w * 7, w * 7 + 7);
      const done = days.filter(d => complete(c.id, d.day)).length;
      return `<details class="week"${w + 1 === openWeek ? ' open' : ''}><summary><span><span class="week__title">Week ${w + 1}</span><span class="small muted">Days ${w * 7 + 1}–${w * 7 + days.length}</span></span><span class="small muted tabular">${done} / ${days.length} completed</span>${icon('caret-down-regular', 'icon week__caret')}</summary>
        <ol class="day-cards">${days.map(d => {
          const s = status(c.id, d.day);
          const ready = s === 'Ready to begin' || s === 'In progress' || s === 'Try again';
          const line = s === 'Completed' ? [`check-circle-regular`, `Completed · Best ${best(c.id, d.day)}%`]
            : s === 'Snapshot locked' ? ['lock-simple-regular', 'Snapshot locked · future week']
            : s === 'Quiz locked' ? ['lock-simple-regular', c.id === 'drugs' ? 'Study snapshot · quiz locked' : 'Topic preview · quiz locked']
            : s === 'Quiz coming soon' ? ['clock-regular', 'Topic preview · quiz coming soon'] : ['circle-regular', s];
          const inner = `<span class="grow"><span class="day-card__title">${esc(d.title)}</span><span class="day-card__meta">Day ${d.day} · ${d.topics.length} focus areas</span><span class="day-card__state">${line[0] === 'circle-regular' ? '<span class="dot" aria-hidden="true"></span>' : icon(line[0])}${esc(line[1])}</span></span>${icon('arrow-right-regular')}`;
          const cls = `day-card${ready ? ' is-ready' : ''}${s === 'Completed' ? ' is-done' : ''}`;
          return `<li>${s === 'Snapshot locked' ? `<button class="${cls}" type="button" data-week-lock="${w + 1}">${inner}</button>` : `<a class="${cls}" href="${href('session', { course: c.id, day: d.day })}">${inner}</a>`}</li>`;
        }).join('')}</ol></details>`;
    }).join('')}${c.id === 'foundations' ? `<p class="plan-foot">${icon('info-regular')}Showing available topic previews. The complete curriculum is still being added.</p>` : ''}</section>`;
  }).join('');
  $('#curriculum-list').addEventListener('click', e => { const b = e.target.closest('[data-week-lock]'); if (b) weekLockDialog(Number(b.dataset.weekLock)); });
};

/* ---------- Session (one scrolling page: snapshot → references → notes → quiz → attempts) ---------- */
const quizCta = (course, day) => !hasQuiz(course, day) ? 'View quiz availability' : draftOf(course)?.day === day ? 'Resume quiz' : complete(course, day) ? 'Practise again' : 'Take quiz';
const renderSession = () => {
  const course = courseParam();
  const c = COURSES[course];
  const raw = P.get('day') || '1';
  const day = /^\d+$/.test(raw) ? Number(raw) : 0;
  const d = c.days[day - 1];
  const root = $('#session');
  const bar = $('#quiz-bar');
  $('#session-course').textContent = c.title;
  $('#session-back').setAttribute('href', window.Nav.route('curriculum', { path: course }));
  bar.hidden = true;
  if (P.get('net') === 'error') {
    root.innerHTML = `<div class="empty">${icon('cloud-slash-duotone')}<h1 class="text-lg">Couldn't load this session</h1><p>Check your connection and try again. Your notes and progress are saved on this device.</p><a class="button" href="${href('session', { course, day: day || 1 })}">${icon('arrows-clockwise-regular')}Try again</a></div>`; return;
  }
  if (!d) {
    root.innerHTML = `<div class="empty">${icon('warning-circle-duotone')}<h1 class="text-lg">Session not found.</h1><p>Choose a day from your weekly planning to get back on track.</p><a class="button" href="${href('curriculum', { path: course })}">Back to your curriculum</a></div>`; return;
  }
  document.title = `${d.title} · Day ${day} — PharmOfCourse`;
  const week = Math.ceil(day / 7);
  if (!canPreview(course, day)) {
    root.innerHTML = `<div class="session-head"><h1>${esc(d.title)}</h1><p class="cluster gap-2"><span class="badge">${icon('calendar-blank-regular')}Week ${week} · Day ${day}</span></p></div>
      <div class="surface empty section" data-treatment="outline">${icon('lock-simple-duotone')}<h2>Keep building, one week at a time.</h2><p>Complete your current week to open this study snapshot and its references.</p><a class="button" href="${href('curriculum', { path: course })}">Back to curriculum</a></div>`; return;
  }
  const open = unlocked(course, day);
  const quiz = hasQuiz(course, day);
  const detailed = course === 'drugs' || day === 1;
  const attempts = attemptsFor(course, day).slice().reverse();

  let snapshot;
  if (course === 'foundations' && day === 1) {
    snapshot = `<h2>The essentials</h2><p class="panel-lead">Start here, then revisit these concepts in your own study materials.</p>
      <dl class="surface concepts" data-treatment="outline">${day1Concepts.map(([h, lead, detail, ic]) => `<div class="concept"><dt>${icon(ic)}${h}</dt><dd><strong>${lead}</strong><br>${detail}</dd></div>`).join('')}</dl>
      <h2 class="panel-gap">Agonist or antagonist?</h2>
      <ul class="lamps">${[['full', 'Full agonist', 'Maximum response', 'forest'], ['partial', 'Partial agonist', 'Submaximal response', 'lime'], ['none', 'Antagonist', 'No response', 'paper']].map(([img, t, r, tone]) => `<li class="lamp surface" data-treatment="outline" data-tone="${tone}"><img src="${esc(window.Nav.asset('../assets/course/response-lamp-' + img + '.png'))}" alt="" width="64" height="64"><span><span class="lamp__title">${t}</span><span class="lamp__sub">Binds to the receptor</span><strong class="lamp__response">${r}</strong></span></li>`).join('')}</ul>`;
  } else if (course === 'drugs') {
    const order7 = day === 7 ? drugs : [...drugs.slice(day - 1), ...drugs.slice(0, day - 1)];
    snapshot = `<h2>The essentials</h2><p class="panel-lead">Start here, then revisit these concepts in your own study materials.</p><p class="caption">${day === 7 ? 'Bring all six drugs together.' : `Today’s focus: ${esc(drugs[day - 1][1])}.`} Review the comparison below before the ten-question recall quiz.</p>
      <dl class="surface concepts" data-treatment="outline">${order7.map(x => `<div class="concept"><dt>${icon('pill-regular')}${esc(x[1])}</dt><dd><strong>${esc(x[2])}</strong><br>${esc(x[4])}<br>Common use: ${esc(x[3])}.</dd></div>`).join('')}</dl>`;
  } else {
    snapshot = `<h2>Your study focus</h2><p class="panel-lead">Look ahead at what you’ll review in this session.</p><p class="caption">Topic preview · the detailed study snapshot is still to be added.</p>
      <dl class="surface concepts" data-treatment="outline">${d.topics.map((t, i) => `<div class="concept"><dt>${esc(t)}</dt><dd>Focus area ${i + 1} of ${d.topics.length}. Revisit this topic in your course materials and capture questions in your notes.</dd></div>`).join('')}</dl>`;
  }
  const refs = course === 'drugs' ? drugs.map(x => ['Drug reference', `${x[1]} · MedlinePlus`, 'Review uses, precautions and patient information.', `https://medlineplus.gov/druginfo/meds/${x[5]}.html`]) : detailed ? day1References : [['Course materials', 'Your class notes and reading', 'Use the topics above to find the relevant sections in your own course materials.']];
  const references = `<h2>Recommended study references</h2><p class="panel-lead">Pair this snapshot with your own course materials.</p>
    <ul class="list-group">${refs.map(([k, t, s, url]) => `<li class="list-row"><span class="list-row__icon">${icon(k === 'Textbook' ? 'book-open-regular' : 'notebook-regular')}</span><span class="list-row__body"><span class="text-xs muted">${esc(k)}</span><span class="list-row__title">${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>` : esc(t)}</span><span class="list-row__description">${esc(s)}</span></span>${url ? icon('arrow-up-right-regular') : ''}</li>`).join('')}</ul>`;

  const cta = quizCta(course, day);
  const lastDay = course === 'drugs' && day === 7;
  const widget = `<aside class="surface quiz-card" data-treatment="outline" data-tone="lime" id="quiz-card" aria-labelledby="quiz-card-title"${open ? '' : ' data-locked'}>
    <h2 id="quiz-card-title">${open ? 'Your daily quiz' : 'A little further along.'}</h2>${open ? '<p class="small muted">At your pace. No time pressure.</p>' : ''}
    <dl class="quiz-facts">${quiz ? `<div><dt>${icon('list-checks-regular')}Daily quiz</dt><dd>10 questions</dd></div>` : ''}<div><dt>${icon('book-open-regular')}Study focus</dt><dd>${d.topics.length} areas</dd></div><div><dt>${icon('path-duotone')}Your session</dt><dd>Day ${day}</dd></div></dl>
    ${open ? `${quiz ? '' : '<p class="small muted">Your study topics are open. Quiz questions are coming soon.</p>'}<a class="button" data-palette="secondary" data-size="lg" href="${href('quiz-prep', { course, day })}">${cta}${icon('arrow-right-regular')}</a>`
      : `<button class="button" data-size="lg" type="button" disabled>${icon('lock-simple-regular')}Quiz locked</button><p class="small muted">Pass the Day ${day - 1} quiz to unlock this one.</p>`}
    <p class="widget-next">${icon('lock-simple-open-regular')}<span>${complete(course, day) ? `Day ${Math.min(day + 1, totalDays(course))} is unlocked. Further practice won’t undo your progress.` : lastDay ? 'Pass this quiz to complete Top drugs Week 1.' : 'Pass this quiz to unlock your next session.'}</span></p>
  </aside>`;
  const attemptsSection = attempts.length ? `<section class="session-section" id="attempts" aria-labelledby="attempts-title"><h2 id="attempts-title">Your attempts</h2><p class="panel-lead">${attempts.length} ${attempts.length === 1 ? 'attempt' : 'attempts'} · Best score ${best(course, day)}%</p>${historyList(attempts)}</section>` : '';
  const doneBanner = complete(course, day) ? `<a class="alert done-banner" data-status="success" href="${href('result', { attempt: latest(course, day).id })}">${icon('check-circle-fill')}<span class="grow"><span class="alert__title">Day ${day} completed · Best score ${best(course, day)}%</span>View latest result →</span></a>` : '';
  const tabs = [['snapshot', 'Study snapshot'], ['references', 'References'], ['notes', 'Your notes'], ...(attempts.length ? [['attempts', 'Your attempts']] : [])];

  root.innerHTML = `${doneBanner}<div class="session-head"><h1>${esc(d.title)}</h1><p class="muted">${course === 'foundations' && day === 1 ? 'A few core concepts. A clearer foundation for what comes next.' : esc(d.description)}</p>
    <p class="cluster gap-2"><span class="badge">${icon('calendar-blank-regular')}Week ${week} · Day ${day}</span><span class="badge">${icon(c.icon)}${esc(c.title)}</span>${detailed ? `<span class="badge">${icon('clock-regular')}About 20 minutes of review</span>` : ''}</p>
    <div class="session-actions" role="group" aria-label="Session actions"><button class="button" data-variant="outline" data-size="sm" type="button" data-dialog-open="share-sheet">${icon('share-network-regular')}Share</button><a class="button" data-variant="outline" data-size="sm" href="#notes" data-focus-notes>${icon('note-pencil-regular')}Add note</a><button class="button" data-variant="outline" data-size="sm" type="button" data-dialog-open="report-sheet">${icon('flag-regular')}Report</button></div></div>
    <nav class="tabs__list session-tabs" aria-label="On this page">${tabs.map(([id, label], i) => `<a class="tabs__tab" href="#${id}"${i === 0 ? ' aria-current="true"' : ''}>${label}</a>`).join('')}</nav>
    <section class="session-section" id="snapshot" aria-label="Study snapshot">${snapshot}</section>
    <section class="session-section" id="references" aria-label="References">${references}</section>
    <section class="session-section" id="notes" aria-labelledby="notes-title"><h2 id="notes-title">Your notes</h2><p class="panel-lead">A useful connection, a question, a way to remember it. Keep your thinking with this day.</p><ul class="notes" id="day-notes"></ul>${composer()}</section>
    ${widget}${attemptsSection}`;

  // Section tabs: smooth-scroll and mark the section in view.
  const tabLinks = $$('.session-tabs a', root);
  tabLinks.forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.hash.slice(1)).scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) tabLinks.forEach(a => { if (a.hash === '#' + en.target.id) { a.setAttribute('aria-current', 'true'); a.parentElement.scrollTo({ left: a.offsetLeft - 20, behavior: 'smooth' }); } else a.removeAttribute('aria-current'); }); }), { rootMargin: '-30% 0px -60% 0px' });
    tabs.forEach(([id]) => io.observe(document.getElementById(id)));
  }
  const jump = P.get('section') || location.hash.slice(1);
  if (jump && document.getElementById(jump)) requestAnimationFrame(() => document.getElementById(jump).scrollIntoView({ block: 'start' }));
  $('[data-focus-notes]', root).addEventListener('click', e => { e.preventDefault(); $('#notes').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => $('#note-text').focus({ preventScroll: true }), 350); });

  // Floating quiz bar mirrors the widget while the widget is off screen; on a locked day it says so, with a disabled action.
  {
    bar.hidden = false;
    bar.toggleAttribute('data-locked', !open);
    $('#quiz-bar-title').textContent = `Day ${day} quiz`;
    $('#quiz-bar-meta').textContent = !open ? `Pass Day ${day - 1} to unlock` : quiz ? '10 questions' : 'Quiz coming soon';
    const go = $('#quiz-bar-go');
    if (open) { go.setAttribute('href', window.Nav.route('quiz-prep', { course, day })); go.innerHTML = `${cta}${icon('arrow-right-regular')}`; }
    else go.outerHTML = `<button class="button" type="button" id="quiz-bar-go" disabled>${icon('lock-simple-regular')}Quiz locked</button>`;
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => bar.toggleAttribute('data-away', e.isIntersecting), { threshold: .15 }).observe($('#quiz-card'));
    // Never cover the note composer while typing.
    $('#note-form').addEventListener('focusin', () => bar.toggleAttribute('data-typing', true)); $('#note-form').addEventListener('focusout', () => bar.removeAttribute('data-typing'));
  }

  // Share: the snapshot link only, never notes.
  const link = new URL(window.Nav.route('session', { course, day }), location.href).href;
  $('#share-link').value = link;
  $('#share-copy').onclick = async () => { try { await navigator.clipboard.writeText(link); $('#share-status').textContent = 'Link copied.'; } catch (_) { $('#share-link').select(); $('#share-status').textContent = 'Select the link and copy it.'; } };
  // Report: drafts only. Reporting isn't connected.
  $('#report-context').textContent = `Day ${day} · ${d.title}`;
  $('#report-form').onsubmit = async e => {
    e.preventDefault(); const t = $('#report-text');
    if (!t.value.trim()) { fieldError(t, 'Please describe the issue.'); t.focus(); return; }
    fieldError(t, '');
    const draft = `PharmOfCourse content report\n${c.title} · Day ${day} · ${d.title}\n\n${t.value.trim()}`;
    try { await navigator.clipboard.writeText(draft); $('#report-status').textContent = 'Report draft copied. It hasn’t been sent.'; } catch (_) { t.select(); $('#report-status').textContent = 'Select the text and copy it. It hasn’t been sent.'; }
  };
  wireNotes(course, day);
};

/* ---------- Notes editor with attachments ---------- */
const ACCEPT = '.png,.jpg,.jpeg,.webp,.pdf,.doc,.docx';
const okType = f => /\.(png|jpe?g|webp|pdf|docx?)$/i.test(f.name);
const MAX_FILES = 3, MAX_SIZE = 1024 * 1024;
const composer = () => `<form class="note-composer surface stack" data-treatment="outline" id="note-form" novalidate>
  <label class="field__label" for="note-text">Add a new note</label>
  <textarea class="field__control" id="note-text" rows="4" maxlength="5000" placeholder="What would you like to remember?"></textarea>
  <div class="attach"><label class="button" data-variant="outline" data-size="sm" for="note-files">${icon('paperclip-regular')}Attach files</label><input class="sr-only" id="note-files" type="file" multiple accept="${ACCEPT}" aria-describedby="note-file-help"><small class="text-xs muted" id="note-file-help">Images, PDF or Word · Up to 3 files, 1 MB each</small></div>
  <div class="file-chips" id="note-pending"></div>
  <p class="field__error" id="note-error" role="alert" hidden></p>
  <button class="button" type="submit" id="note-save" disabled>Save note</button>
  <span class="sr-only" id="note-status" role="status"></span>
</form>`;
const readFiles = files => Promise.all([...files].map(f => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok({ name: f.name, type: f.type, size: f.size, data: r.result }); r.onerror = fail; r.readAsDataURL(f); })));
const noteCard = (n, i) => `<li class="note" data-note="${esc(n.id)}"><div class="note__head">${icon('notebook-regular')}<span class="grow font-medium">Day ${n.day} · Note ${i + 1}</span><button class="button button--icon" data-variant="ghost" data-size="sm" type="button" data-note-edit aria-label="Edit note ${i + 1}">${icon('pencil-simple-regular')}</button><button class="button button--icon" data-variant="ghost" data-size="sm" type="button" data-note-remove aria-label="Remove note ${i + 1}">${icon('trash-regular')}</button></div>${n.text ? `<p class="note__text">${esc(n.text)}</p>` : ''}${(n.files || []).length ? `<div class="file-chips">${n.files.map(f => fileChip(f)).join('')}</div>` : ''}</li>`;
const wireNotes = (course, day) => {
  const form = $('#note-form'); if (!form) return;
  const text = $('#note-text'), input = $('#note-files'), save$ = $('#note-save'), err = $('#note-error'), status$ = $('#note-status');
  let pending = [], loading = false, editing = null, editFiles = [];
  const mine = () => state.notes.filter(n => n.course === course && n.day === day);
  const draw = () => { $('#day-notes').innerHTML = mine().map(noteCard).join(''); };
  const error = msg => { err.textContent = msg || ''; err.hidden = !msg; };
  const sync = () => { save$.disabled = loading || (!text.value.trim() && !pending.length); $('#note-pending').innerHTML = pending.map((f, i) => fileChip(f, { remove: true, index: i })).join(''); };
  const dirty = () => text.value.trim() || pending.length || editing;
  window.addEventListener('beforeunload', e => { if (dirty()) { e.preventDefault(); e.returnValue = ''; } });
  draw(); sync();
  text.addEventListener('input', sync);
  input.addEventListener('change', async () => {
    const chosen = [...input.files]; input.value = '';
    if (pending.length + chosen.length > MAX_FILES || chosen.some(f => f.size > MAX_SIZE || !okType(f))) { error('Choose up to 3 images, PDFs or Word documents, each no larger than 1 MB.'); return; }
    error(''); loading = true; sync();
    try { pending = pending.concat(await readFiles(chosen)); status$.textContent = `${pending.length} ${pending.length === 1 ? 'file' : 'files'} attached. Save your note to keep them.`; }
    catch (_) { error('Couldn’t read that file. Try attaching it again.'); }
    loading = false; sync();
  });
  $('#note-pending').addEventListener('click', e => { const b = e.target.closest('[data-remove-file]'); if (b) { pending.splice(Number(b.dataset.removeFile), 1); sync(); } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (loading) { error('Wait for your attachments to finish loading.'); return; }
    if (!text.value.trim() && !pending.length) { error('Write a note or attach a file before saving. Use Remove to delete a saved note.'); return; }
    state.notes.push({ id: 'n' + Date.now(), course, day, text: text.value.trim(), files: pending, at: Date.now() });
    if (!save()) { state.notes.pop(); error('Couldn’t save this change. Please try again, or copy your note before leaving.'); return; }
    error(''); text.value = ''; pending = []; sync(); draw(); shared(); status$.textContent = 'Note added.'; toast('Note added');
  });
  $('#day-notes').addEventListener('click', e => {
    const li = e.target.closest('[data-note]'); if (!li) return;
    const note = state.notes.find(n => n.id === li.dataset.note);
    if (e.target.closest('[data-note-remove]')) {
      li.insertAdjacentHTML('beforeend', `<div class="note__confirm" role="group" aria-label="Confirm removal"><p class="small">Remove this note? This cannot be undone.</p><div class="cluster gap-2"><button class="button" data-size="sm" data-variant="outline" type="button" data-note-keep>Keep note</button><button class="button button--danger" data-size="sm" type="button" data-note-confirm>Remove note</button></div></div>`);
      $('[data-note-keep]', li).focus();
    } else if (e.target.closest('[data-note-keep]')) { $('.note__confirm', li).remove(); }
    else if (e.target.closest('[data-note-confirm]')) { state.notes = state.notes.filter(n => n !== note); save(); draw(); shared(); status$.textContent = 'Note removed.'; toast('Note removed'); }
    else if (e.target.closest('[data-note-edit]')) {
      if (editing && editing !== note.id) { error('Save or cancel your current edit before editing another note.'); return; }
      editing = note.id; editFiles = [...(note.files || [])];
      const drawEdit = () => { $('.file-chips', li) && ($('.file-chips', li).innerHTML = editFiles.map((f, i) => fileChip(f, { remove: true, index: i })).join('')); };
      li.innerHTML = `<form class="stack gap-2" data-note-save><label class="field__label" for="edit-${note.id}">Edit note</label><textarea class="field__control" id="edit-${note.id}" rows="4" maxlength="5000">${esc(note.text)}</textarea><div class="file-chips"></div><div class="cluster gap-2"><button class="button" data-size="sm" type="submit">Save</button><button class="button" data-size="sm" data-variant="ghost" type="button" data-note-cancel>Cancel</button></div></form>`;
      drawEdit(); $('textarea', li).focus();
      li.onclick = ev => { const b = ev.target.closest('[data-remove-file]'); if (b) { editFiles.splice(Number(b.dataset.removeFile), 1); drawEdit(); } };
    } else if (e.target.closest('[data-note-cancel]')) { editing = null; li.onclick = null; draw(); }
  });
  $('#day-notes').addEventListener('submit', e => {
    e.preventDefault(); const li = e.target.closest('[data-note]'); const note = state.notes.find(n => n.id === li.dataset.note);
    const value = $('textarea', li).value.trim();
    if (!value && !editFiles.length) { error('Write a note or attach a file before saving. Use Remove to delete a saved note.'); return; }
    const before = { text: note.text, files: note.files };
    note.text = value; note.files = editFiles;
    if (!save()) { Object.assign(note, before); error('Couldn’t save this change. Please try again, or copy your note before leaving.'); return; }
    error(''); editing = null; li.onclick = null; draw(); status$.textContent = 'Note updated.'; toast('Note updated');
  });
};

/* ---------- Quiz engine ---------- */
const quizTarget = () => {
  if (P.get('source') === 'checkpoint') return { course: 'checkpoint', day: 1, bank: toQuestions(checkpointBank), title: 'Week 1 checkpoint', label: 'School checkpoint', total: 5 };
  const course = courseParam(); const day = Number(P.get('day')) || draftOf(course)?.day || currentDay(course);
  return { course, day, bank: bankFor(course, day), title: COURSES[course].days[day - 1]?.title || '', label: COURSES[course].title, total: 10 };
};
const getDraft = t => t.course === 'checkpoint' ? (state.checkpoint && !state.checkpoint.finishedAt ? state.checkpoint : null) : draftOf(t.course);
const setDraft = (t, d) => { if (t.course === 'checkpoint') state.checkpoint = d; else if (d) state.drafts[t.course] = d; else delete state.drafts[t.course]; };
const deadline = d => d.mode === 'timed' ? (d.timerStartedAt || d.startedAt) + d.minutes * 60000 : Infinity;
// Ends a draft and records the attempt; unanswered questions count as incorrect.
const finishDraft = (t, d, timedOut = false) => {
  const finishedAt = Math.min(Date.now(), deadline(d));
  const answers = Array.from({ length: t.total }, (_, i) => d.answers[i] ?? null);
  if (t.course === 'checkpoint') { state.checkpoint = { ...d, answers, finishedAt }; save(); return { checkpoint: true }; }
  const attempt = { id: `${t.course}-${t.day}-${Date.now()}`, course: t.course, day: t.day, answers: answers.map(v => v ?? -1), mode: d.mode, minutes: d.minutes, startedAt: d.startedAt, timerStartedAt: d.timerStartedAt, finishedAt, timedOut };
  state.attempts.push(attempt); setDraft(t, null); save(); return attempt;
};
const goResult = r => r.checkpoint ? window.Nav.replace('result', { source: 'checkpoint' }) : window.Nav.replace('result', { attempt: r.id });

const renderQuizPrep = () => {
  const t = quizTarget(); const root = $('#prep');
  const study = window.Nav.route('session', { course: t.course, day: t.day });
  $('#prep-back').setAttribute('href', study);
  const draft = getDraft(t);
  const unavailable = (h, p, label = 'Review study topics', to = study) => { root.innerHTML = `<p class="eyebrow">A little practice. A clearer understanding.</p><h1 class="page-title">${esc(t.title)}</h1><section class="surface form-card section-tight" data-treatment="outline"><h2 class="text-lg">${h}</h2><p class="small muted">${p}</p><a class="button" href="${esc(to)}">${label}${icon('arrow-right-regular')}</a></section>`; };
  if (!unlocked(t.course, t.day) || !canPreview(t.course, t.day)) return unavailable('One session at a time.', `Pass the Day ${t.day - 1} quiz to unlock this session.`);
  if (!hasQuiz(t.course, t.day)) return unavailable('Your next step is open.', 'You can review this session’s topics. Its quiz questions haven’t been added to this prototype yet.');
  if (draft && draft.day !== t.day) return unavailable('Finish your current quiz first.', `You have a saved quiz for Day ${draft.day} in this course. Your other course is unaffected.`, `Resume Day ${draft.day}`, window.Nav.route('quiz-prep', { course: t.course, day: draft.day }));
  const lastDay = t.course === 'drugs' && t.day === 7;
  const mode = draft?.mode || (P.get('mode') === 'timed' ? 'timed' : 'untimed');
  const minutes = draft?.minutes || 15;
  const n = draft ? draft.answers.filter(v => v != null).length : 0;
  root.innerHTML = `<p class="eyebrow">A little practice. A clearer understanding.</p><h1 class="page-title">${esc(t.title)}</h1>
    <section class="surface form-card section-tight" data-treatment="outline" aria-labelledby="prep-h">
      <h2 class="text-lg" id="prep-h">${draft ? 'Pick up where you left off.' : 'Ready to put it into practice?'}</h2>
      <p class="small muted">${draft ? `${n} of 10 answers submitted. Your earlier answers are locked.` : 'Ten questions to connect today’s concepts. Take your time and trust what you’ve learned.'}</p>
      <dl class="prep-facts"><div>${icon('list-checks-regular')}<dt class="sr-only">Questions</dt><dd><strong>10</strong><span>questions</span></dd></div><div>${icon('target-regular')}<dt class="sr-only">Pass mark</dt><dd><strong>80%</strong><span>to pass</span></dd></div><div>${icon('lock-simple-open-regular')}<dt class="sr-only">Unlocks</dt><dd><strong>${lastDay ? 'Week 1' : `Day ${t.day + 1}`}</strong><span>${lastDay ? 'complete on passing' : 'unlocks on passing'}</span></dd></div></dl>
      <form id="prep-form" class="form-stack">
        <fieldset class="stack gap-2"><legend>Choose your pace</legend>
          <label class="option"><input type="radio" name="mode" value="untimed"${mode !== 'timed' ? ' checked' : ''}><span class="option__body"><span class="option__title">At my own pace</span><span class="option__description">No timer. Make space to think.</span></span>${icon('coffee-regular')}</label>
          <label class="option"><input type="radio" name="mode" value="timed"${mode === 'timed' ? ' checked' : ''}><span class="option__body"><span class="option__title">Timed practice</span><span class="option__description">Practise working within a time limit.</span></span>${icon('timer-regular')}</label>
        </fieldset>
        <div class="field" id="prep-minutes"${mode === 'timed' ? '' : ' hidden'}><label class="field__label" for="quiz-minutes">Practice time limit</label><div class="select"><select class="field__control" id="quiz-minutes" name="minutes">${[10, 15, 20].map(v => `<option value="${v}"${v === minutes ? ' selected' : ''}>${v} minutes</option>`).join('')}</select></div>
          <p class="field__help">${draft ? draft.mode === 'timed' ? 'Your countdown keeps running while you’re away. Changing the limit applies to that same countdown.' : 'The countdown starts when you resume. Time already spent at your own pace won’t count.' : 'Choose a demo limit. The course time limit is not finalized.'} Unanswered questions count as incorrect when time ends.</p></div>
        <button class="button" data-palette="secondary" data-size="lg" type="submit">${draft ? 'Resume quiz' : 'Start quiz'}${icon('arrow-right-regular')}</button>
      </form>
    </section>
    <aside class="surface guidance section-tight" aria-labelledby="guide-h"><span class="tile-icon">${icon('path-duotone')}</span><h2 class="text-lg" id="guide-h">One question.<br>One step forward.</h2>
      <ol class="guidance__list"><li><strong>Choose, then submit.</strong><p>You can change a selection before submitting. After that, your answer is locked.</p></li><li><strong>Learn from the result.</strong><p>See which answers need work. Correct answers and explanations unlock on a passed attempt.</p></li><li><strong>Keep your momentum.</strong><p>Pass with 8 out of 10 to complete Day ${t.day}.${lastDay ? ' Finish your first week.' : ` Day ${t.day + 1} opens right away.`}</p></li></ol>
      <a class="button--link" href="${esc(window.Nav.route('session', { course: t.course, day: t.day, section: 'notes' }))}">A little more review? Open your notes${icon('arrow-up-right-regular')}</a></aside>`;
  const form = $('#prep-form');
  form.addEventListener('change', () => { $('#prep-minutes').hidden = form.mode.value !== 'timed'; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const chosen = form.mode.value; const mins = Number(form.minutes.value) || 15;
    let d = getDraft(t);
    if (d) { // Resume: switching to timed starts the countdown now; a changed limit applies to the same countdown.
      if (chosen === 'timed' && d.mode !== 'timed') d.timerStartedAt = Date.now();
      d.mode = chosen; d.minutes = mins;
      if (Date.now() >= deadline(d)) return goResult(finishDraft(t, d, true));
    } else d = { course: t.course, day: t.day, answers: [], choice: null, mode: chosen, minutes: mins, startedAt: Date.now(), timerStartedAt: chosen === 'timed' ? Date.now() : null };
    setDraft(t, d); save(); window.Nav.go('quiz', { course: t.course, day: t.day });
  });
};

const renderQuiz = () => {
  const t = quizTarget();
  const preview = P.has('q'); // Canvas/portal preset: a question without touching saved progress.
  let d = preview ? { course: t.course, day: t.day, answers: t.bank.slice(0, Math.max(0, Number(P.get('q')) - 1)).map(q => q.answer), choice: null, mode: P.get('mode') === 'timed' ? 'timed' : 'untimed', minutes: 15, startedAt: Date.now() - 4 * 60000, timerStartedAt: Date.now() - 4 * 60000 } : getDraft(t);
  if (!d) { if (t.course === 'checkpoint') window.Nav.replace('checkpoint'); else window.Nav.replace('quiz-prep', { course: t.course, day: t.day }); return; }
  $('#quiz-back').setAttribute('href', t.course === 'checkpoint' ? window.Nav.route('checkpoint') : window.Nav.route('quiz-prep', { course: t.course, day: t.day }));
  $('#quiz-title').textContent = t.course === 'checkpoint' ? 'Checkpoint' : 'Quiz';
  const pill = $('#quiz-pill');
  let handle;
  const tick = () => {
    if (d.mode !== 'timed') { pill.innerHTML = `${icon('coffee-regular')}At your own pace`; pill.removeAttribute('data-timed'); return; }
    const left = Math.max(0, deadline(d) - Date.now());
    pill.setAttribute('data-timed', ''); pill.toggleAttribute('data-low', left <= 60000);
    pill.innerHTML = `${icon('timer-regular')}<span role="timer">${clock(Math.ceil(left / 1000))} remaining</span>`;
    if (!left && !preview) { clearInterval(handle); goResult(finishDraft(t, d, true)); }
  };
  tick(); if (d.mode === 'timed') handle = setInterval(tick, 1000);
  const draw = () => {
    const i = d.answers.length; const q = t.bank[i]; const opts = order(q, t.day);
    const picked = preview && P.has('pick') ? opts[Number(P.get('pick')) - 1] : d.choice;
    $('#quiz-count').innerHTML = `Question ${i + 1}<span> / ${t.total}</span>`;
    $('#quiz-progress').innerHTML = t.bank.map((_, k) => `<span${k < i ? ' data-done' : k === i ? ' data-current' : ''}></span>`).join('');
    $('#quiz-progress').setAttribute('aria-valuenow', i); $('#quiz-progress').setAttribute('aria-valuemax', t.total);
    $('#quiz-topic').textContent = `${q.topic} · Select one answer`;
    $('#quiz-question').textContent = q.question;
    $('#quiz-options').innerHTML = opts.map((o, k) => `<label class="option answer"><input type="radio" name="answer" value="${o}"${picked === o ? ' checked' : ''}><span class="answer__key" aria-hidden="true">${'ABCD'[k]}</span><span class="option__body"><span class="option__title">${esc(q.options[o])}</span></span><span class="answer__check" aria-hidden="true">${icon('check-circle-fill')}</span></label>`).join('');
    $('#quiz-submit').innerHTML = `${i === t.total - 1 ? 'Finish quiz' : 'Submit & continue'}${icon('arrow-right-regular')}`;
    $('#quiz-submit').disabled = picked == null;
    $('#quiz-question').focus({ preventScroll: true });
  };
  draw();
  $('#quiz-options').addEventListener('change', e => { d.choice = Number(e.target.value); $('#quiz-submit').disabled = false; if (!preview) save(); });
  $('#quiz-form').addEventListener('submit', e => {
    e.preventDefault(); if (preview || d.choice == null) return;
    d.answers.push(d.choice); d.choice = null;
    if (d.answers.length === t.total) return goResult(finishDraft(t, d));
    save(); draw(); window.scrollTo({ top: 0 });
  });
  if (!storageOk) $('#quiz-storage').hidden = false;
};

/* ---------- Result ---------- */
const reviewList = (bank, answers, passed) => `<section class="review" aria-labelledby="review-title"><div class="review__head"><h2 id="review-title">${passed ? 'Your answers, explained' : 'Your answers'}</h2><label class="choice"><input type="checkbox" id="missed-only">Needs review only</label></div>
  <ol class="review__list" id="review-list">${bank.map((q, i) => {
    const a = answers[i]; const right = a === q.answer; const none = a == null || a < 0;
    return `<li data-correct="${right}"><details class="review-item" data-right="${right}"><summary><span class="review-item__mark">${icon(right ? 'check-circle-fill' : 'x-circle-fill')}<span class="sr-only">${right ? 'Correct' : 'Incorrect'}</span></span><span class="grow"><strong>${String(i + 1).padStart(2, '0')} · ${esc(q.topic)}</strong><small>${right ? 'Correct' : none ? 'Unanswered' : 'Needs review'}</small></span>${icon('caret-down-regular', 'icon week__caret')}</summary>
      <div class="review-item__body"><h3>${esc(q.question)}</h3><p class="answer-block" data-right="${right}"><strong>Your answer</strong>${none ? 'Not submitted' : esc(q.options[a])}</p>${passed && !right ? `<p class="answer-block" data-right="true"><strong>Correct answer</strong>${esc(q.options[q.answer])}</p>` : ''}${passed ? `<p class="small">${esc(q.explanation)}</p>` : '<p class="small muted review-locked">Pass this quiz to reveal the correct answer and explanation.</p>'}</div></details></li>`;
  }).join('')}</ol><p class="small muted" id="no-missed" hidden>All ten correct. Nothing to revisit in this attempt.</p></section>`;
const wireReview = () => {
  const box = $('#missed-only'); if (!box) return;
  box.addEventListener('change', () => { const items = $$('#review-list > li'); items.forEach(li => { li.hidden = box.checked && li.dataset.correct === 'true'; }); $('#no-missed').hidden = !(box.checked && items.every(li => li.hidden)); });
};
const refLink = (course, day) => course === 'drugs' ? 'https://medlineplus.gov/druginformation.html' : day === 2 ? 'https://www.ncbi.nlm.nih.gov/books/NBK557744/' : day >= 3 && day <= 5 ? 'https://www.ncbi.nlm.nih.gov/sites/books/NBK595003/' : 'https://pharmacologyeducation.org/pharmacodynamics/';
const renderResult = () => {
  const root = $('#result');
  if (P.get('source') === 'checkpoint') {
    const bank = toQuestions(checkpointBank);
    const cp = state.checkpoint && state.checkpoint.finishedAt ? state.checkpoint : { answers: bank.map(q => q.answer), finishedAt: Date.now() };
    const right = cp.answers.filter((v, i) => v === bank[i].answer).length;
    $('#result-back').setAttribute('href', window.Nav.route('school'));
    root.innerHTML = `<p class="eyebrow">School checkpoint</p><h1 class="page-title">Week 1 checkpoint</h1>
      <section class="surface score-card section-tight" data-treatment="outline"><div class="score-ring" style="--score:${right * 20}%"><div><strong class="tabular">${right}<span> / 5</span></strong><span>correct</span></div></div><h2 class="text-xl">Submitted to your school</h2><p class="small muted">${esc(SCHOOL.name)} can now see this checkpoint. It doesn’t affect your daily course progress.</p><a class="button" data-variant="outline" href="${href('school')}">Back to My school${icon('arrow-right-regular')}</a></section>
      ${reviewList(bank, cp.answers, true)}`;
    wireReview(); return;
  }
  const outcome = P.get('outcome');
  let a = state.attempts.find(x => x.id === P.get('attempt')) || state.attempts.at(-1);
  if (outcome) a = { ...fixtureAttempt(outcome === 'week' ? 'drugs' : 'foundations', outcome === 'week' ? 7 : 1, outcome === 'fail' ? 5 : 9, 0), timedOut: false };
  if (!a) { root.innerHTML = `<div class="empty">${icon('clipboard-text-regular')}<h1 class="text-lg">No result yet</h1><p>Finish a quiz to see your score and answer review here.</p><a class="button" href="${href('home')}">Go to Home</a></div>`; return; }
  const c = COURSES[a.course]; const d = c.days[a.day - 1]; const score = scoreOf(a); const passed = score >= PASS; const bank = bankFor(a.course, a.day);
  const lastDay = a.course === 'drugs' && a.day === 7;
  const alreadyDone = !passed && complete(a.course, a.day) && !outcome;
  const study = window.Nav.route('session', { course: a.course, day: a.day });
  $('#result-back').setAttribute('href', P.get('from') === 'progress' ? window.Nav.route('progress') : study);
  document.title = `${score}% · Quiz result — PharmOfCourse`;
  const outcomeText = `${a.timedOut ? 'Your practice time ended. Unanswered questions count as incorrect. ' : ''}${passed ? (lastDay ? 'You’ve completed all seven sessions. Revisit your notes or practise again.' : `You’ve passed ${esc(d.title)}. Your next session is now open—no need to wait until tomorrow.`) : alreadyDone ? 'You’ve already completed this day. This attempt won’t undo your progress.' : `You need 8 correct answers to pass.${lastDay ? '' : ` Day ${a.day + 1} stays locked until then.`}`}`;
  const primary = passed ? `<a class="button" data-palette="secondary" data-size="lg" href="${href(lastDay ? 'curriculum' : 'session', lastDay ? { path: 'drugs' } : { course: a.course, day: a.day + 1 })}">${lastDay ? 'View Week 1' : `Open Day ${a.day + 1}`}${icon('arrow-right-regular')}</a>`
    : `<a class="button" data-palette="secondary" data-size="lg" href="${href('quiz-prep', { course: a.course, day: a.day })}">Try again${icon('arrow-counter-clockwise-regular')}</a>`;
  root.innerHTML = `<p class="eyebrow">Your quiz result</p><h1 class="page-title">${esc(d.title)}</h1>
    <section class="surface score-card section-tight" data-treatment="outline" aria-label="Quiz score">
      <div class="score-ring${passed ? '' : ' needs-review'}" style="--score:${score}%"><div><strong class="tabular">${score}<span>%</span></strong><span>${correctOf(a)} of 10 correct</span></div></div>
      <h2 class="text-xl">${passed ? 'Well done.' : 'Keep building.'}</h2>
      <dl class="score-facts"><div><dt>Pass mark</dt><dd>80%</dd></div><div><dt>Time taken</dt><dd class="tabular">${clock(elapsed(a))}</dd></div><div><dt>Practice mode</dt><dd>${a.mode === 'timed' ? 'Timed' : 'Untimed'}</dd></div></dl>
      <div class="stack gap-2"><a class="button" data-variant="outline" href="${href('progress')}">View progress${icon('arrow-right-regular')}</a><a class="button" data-variant="ghost" href="${href('home')}">${icon('house-regular')}Go home</a></div>
    </section>
    <section class="outcome section-tight${passed ? ' is-pass' : ''}"><p class="eyebrow outcome__label">${icon(passed ? 'check-circle-regular' : 'arrow-counter-clockwise-regular')}${passed ? `Day ${a.day} completed` : 'A little more practice'}</p><h2 class="text-lg">${passed ? (lastDay ? 'Week 1 completed.' : `Day ${a.day + 1} is ready when you are.`) : 'Review, reconnect, try again.'}</h2><p class="small">${outcomeText}</p>
      <div class="outcome__actions">${primary}<a class="button--link" href="${esc(window.Nav.route('session', { course: a.course, day: a.day, section: 'notes' }))}">Review your notes</a></div></section>
    ${reviewList(bank, a.answers, passed)}
    <p class="caption">Sample explanations for design review. <a href="${refLink(a.course, a.day)}" target="_blank" rel="noopener noreferrer">Pharmacology reference${icon('arrow-up-right-regular')}</a></p>
    <div class="result-footer">${passed ? `<a class="button" data-variant="outline" href="${href('quiz-prep', { course: a.course, day: a.day })}">Practise again</a>` : ''}<a class="button--link" href="${href('home')}">Back to Home${icon('arrow-right-regular')}</a></div>`;
  wireReview();
};

/* ---------- Progress ---------- */
const renderProgress = () => {
  const begun = started();
  const total = begun.reduce((n, id) => n + totalDays(id), 0);
  const sessions = begun.reduce((n, id) => n + completedCount(id), 0);
  const avg = average(state.attempts);
  $('#progress-stats').innerHTML = `<div class="stat" data-tone="forest"><span class="stat__icon">${icon('check-circle-duotone')}</span><span class="stat__label">Sessions completed</span><strong class="stat__value tabular">${sessions}${total ? `<span> / ${total}</span>` : ''}</strong><span class="stat__hint">${begun.length ? `${begun.length} ${begun.length === 1 ? 'module' : 'modules'} started` : 'Start a session to begin your progress'}</span></div>
    <div class="stat" data-tone="lime"><span class="stat__icon">${icon('stack-duotone')}</span><span class="stat__label">Quiz attempts</span><strong class="stat__value tabular">${state.attempts.length}</strong><span class="stat__hint">Every practice attempt counts</span></div>
    <div class="stat" data-tone="paper"><span class="stat__icon">${icon('target-duotone')}</span><span class="stat__label">Average score</span><strong class="stat__value tabular">${avg == null ? '—' : avg + '%'}</strong><span class="stat__hint">${avg == null ? 'Available after your first quiz' : 'Across all attempts, including retakes'}</span></div>`;
  const modules = begun.length ? begun : ['foundations'];
  const sel = modules.includes(P.get('path')) ? P.get('path') : modules[0];
  $('#progress-chips').hidden = modules.length < 2;
  $('#progress-chips').innerHTML = modules.map(id => `<a class="chip" href="${href('progress', { path: id })}"${id === sel ? ' aria-current="page"' : ''}>${icon(COURSES[id].icon)}${esc(COURSES[id].title)}</a>`).join('');
  const c = COURSES[sel]; const done = completedCount(sel); const tries = attemptsFor(sel); const a = average(tries);
  $('#progress-course').innerHTML = `<div class="split"><h3 class="text-md">${esc(c.title)}</h3></div><p class="small"><strong class="tabular">${done} of ${totalDays(sel)}</strong> <span class="muted">sessions completed</span></p>
    <div class="meter" role="progressbar" aria-label="${esc(c.title)} completion" aria-valuemin="0" aria-valuemax="${totalDays(sel)}" aria-valuenow="${done}"><span style="--value:${done / totalDays(sel)}"></span></div>
    <dl class="mini-facts"><div><dt>Quiz attempts</dt><dd class="tabular">${tries.length}</dd></div><div><dt>Average score</dt><dd class="tabular">${a == null ? '—' : a + '%'}</dd></div></dl>`;
  const draft = draftOf(sel); const day = currentDay(sel); const d = c.days[day - 1];
  const [ic, h, p] = draft ? ['lock-simple-open-regular', 'Your quiz is in progress', 'Your submitted answers are saved. Continue where you left off.']
    : day > 1 ? ['lock-simple-open-regular', day === 8 && complete(sel, 7) ? 'Week 1 completed' : `Day ${day} is open`, day === 8 && complete(sel, 7) ? 'Week 1 completed. Explore the Week 2 topic previews.' : 'Review your topics, then take the next ten-question quiz.']
    : ['path-duotone', `Start with ${d.title}`, 'Pass Day 1 with 80% to unlock your next session.'];
  $('#progress-next').innerHTML = `<div class="next-step__head"><span class="tile-icon" aria-hidden="true">${icon(ic)}</span><span class="grow"><span class="next-step__title">${esc(h)}</span><span class="small muted">${esc(p)}</span></span></div><a class="button" href="${href('session', { course: sel, day: draft ? draft.day : day })}">${draft ? 'Resume session' : 'Open session'}${icon('arrow-right-regular')}</a>`;
  // Earlier programs: listed when there are any, otherwise the standard empty state.
  const previous = P.get('history') === 'sample' ? [{ program: 'Example School of Pharmacy · Spring 2026 cohort', detail: 'Foundational knowledge · 14 of 14 sessions · Average 86%', status: 'Completed Jun 2026' }] : (state.previous || []);
  $('#progress-enrollments').innerHTML = previous.length
    ? `<ul class="list-group">${previous.map(e => `<li class="list-row"><span class="list-row__icon">${icon('graduation-cap-duotone')}</span><span class="list-row__body"><span class="list-row__title">${esc(e.program)}</span><span class="list-row__description">${esc(e.detail)}</span><span class="badge enrollment__status" data-status="success">${esc(e.status)}</span></span></li>`).join('')}</ul>`
    : `<div class="surface empty" data-treatment="outline">${icon('graduation-cap-duotone')}<h3>No earlier programs</h3><p>Programs you finish or leave will appear here, with the progress you made.</p></div>`;
  const list = state.attempts.slice().reverse();
  $('#history-count').textContent = `${list.length} ${list.length === 1 ? 'attempt' : 'attempts'}`;
  $('#progress-history').innerHTML = list.length ? historyList(list).replaceAll('?attempt=', '?from=progress&attempt=')
    : `<div class="surface empty" data-treatment="outline">${icon('clock-counter-clockwise-duotone')}<h3>Your first attempt starts the story</h3><p>Finish a quiz to see your score, result and answer review here.</p></div>`;
};

/* ---------- Study notes ---------- */
const renderNotes = () => {
  const form = $('#notes-filter');
  const ordered = () => state.notes.slice().sort((a, b) => (a.course === b.course ? 0 : a.course === 'foundations' ? -1 : 1) || a.day - b.day);
  const fillWeeks = () => {
    const course = form.course.value;
    const weeks = course ? Math.ceil(totalDays(course) / 7) : 2;
    form.week.innerHTML = '<option value="">All weeks</option>' + Array.from({ length: weeks }, (_, i) => `<option value="${i + 1}">Week ${i + 1}</option>`).join('');
  };
  const fillSessions = () => {
    const course = form.course.value; const week = Number(form.week.value);
    const opts = ['foundations', 'drugs'].filter(id => !course || id === course).flatMap(id => COURSES[id].days.filter(d => !week || Math.ceil(d.day / 7) === week).map(d => [`${id}:${d.day}`, `${COURSES[id].short} · Day ${d.day} · ${d.title}`]));
    form.session.innerHTML = '<option value="">All sessions</option>' + opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('');
  };
  if (P.get('course')) form.course.value = P.get('course');
  fillWeeks(); fillSessions();
  if (P.get('q')) form.q.value = P.get('q');
  const draw = () => {
    const q = form.q.value.trim().toLowerCase(); const course = form.course.value; const week = Number(form.week.value); const session = form.session.value;
    const all = ordered();
    const list = all.filter(n => (!course || n.course === course) && (!week || Math.ceil(n.day / 7) === week) && (!session || session === `${n.course}:${n.day}`)
      && (!q || n.text.toLowerCase().includes(q) || COURSES[n.course].days[n.day - 1].title.toLowerCase().includes(q) || (n.files || []).some(f => f.name.toLowerCase().includes(q))));
    if (!all.length) { $('#notes-list').innerHTML = `<div class="surface empty" data-treatment="outline">${icon('notebook-duotone')}<h2>No notes yet</h2><p>Capture a question or a useful connection in a study session.</p><a class="button--link" href="${href('session', { course: state.course, day: currentDay(state.course), section: 'notes' })}">Open today’s study notes${icon('arrow-right-regular')}</a></div>`; return; }
    if (!list.length) { $('#notes-list').innerHTML = `<div class="surface empty" data-treatment="outline">${icon('magnifying-glass-regular')}<h2>No notes for this selection</h2><p>Try another week or session to find your notes.</p><button class="button--link" type="button" data-clear>Clear filters${icon('arrow-right-regular')}</button></div>`; return; }
    $('#notes-list').innerHTML = `<ul class="notes">${list.map(n => {
      const d = COURSES[n.course].days[n.day - 1]; const i = state.notes.filter(x => x.course === n.course && x.day === n.day).indexOf(n);
      return `<li class="note"><a class="note__head" href="${href('session', { course: n.course, day: n.day, section: 'notes' })}">${icon('notebook-regular')}<span class="grow font-medium">Day ${n.day} · Note ${i + 1}</span>${icon('arrow-up-right-regular')}<span class="sr-only">Open in session</span></a><p class="note__context"><strong>${esc(d.title)}</strong><span class="muted"> · ${esc(COURSES[n.course].title)} · Week ${Math.ceil(n.day / 7)}</span></p>${n.text ? `<p class="note__text">${esc(n.text)}</p>` : ''}${(n.files || []).length ? `<div class="file-chips">${n.files.map(f => fileChip(f)).join('')}</div>` : ''}</li>`;
    }).join('')}</ul>`;
  };
  form.addEventListener('input', e => { if (e.target === form.course) { fillWeeks(); fillSessions(); } else if (e.target === form.week) fillSessions(); draw(); });
  form.addEventListener('submit', e => e.preventDefault());
  $('#notes-list').addEventListener('click', e => { if (e.target.closest('[data-clear]')) { form.reset(); fillWeeks(); fillSessions(); draw(); form.q.focus(); } });
  draw();
};

/* ---------- My school + checkpoint ---------- */
const renderSchool = () => {
  const paused = P.get('access') === 'paused';
  const responded = state.responded || P.get('demo') === 'caughtup';
  $('#school-paused').hidden = !paused;
  $('#school-requests').innerHTML = responded ? `<div class="surface empty" data-treatment="outline">${icon('check-circle-duotone')}<h3>You're all caught up</h3><p>New requests from your school will appear here.</p></div>`
    : `<article class="surface request" data-treatment="outline"><div class="split"><span class="badge" data-status="warning">Response requested</span><span class="text-xs muted">By Oct 6</span></div><h3 class="text-md">Which topics should our review session cover?</h3><p class="small muted">Dr. Rivera is planning Friday's cohort review. Share the Week 1 topics you'd like to revisit.</p><button class="button" type="button" data-dialog-open="respond-sheet"${paused ? ' disabled' : ''}>Respond</button></article>`;
  const cp = state.checkpoint && state.checkpoint.finishedAt;
  const closed = P.get('checkpoint') === 'closed';
  $('#school-quiz').innerHTML = `<a class="list-row" href="${href('checkpoint', closed ? { state: 'closed' } : {})}"><span class="list-row__icon">${icon('clipboard-text-regular')}</span><span class="list-row__body"><span class="list-row__title">Week 1 checkpoint</span><span class="list-row__description">${closed ? 'Closed Oct 3' : cp ? 'Submitted · thank you' : '5 questions · due Oct 8 · 2 attempts'}</span></span>${cp ? '<span class="badge" data-status="success">Done</span>' : closed ? '<span class="badge">Closed</span>' : '<span class="badge" data-status="info">New</span>'}${icon('caret-right-regular')}</a>`;
  $('#respond-form').onsubmit = e => { e.preventDefault(); state.responded = true; save(); e.target.closest('dialog').close(); toast('Response sent to your school'); renderSchool(); };
};
const renderCheckpoint = () => {
  const closed = P.get('state') === 'closed';
  const done = state.checkpoint && state.checkpoint.finishedAt;
  $('#cp-closed').hidden = !closed;
  $('#cp-start').hidden = closed;
  $('#cp-done').hidden = !done || closed;
  $('#cp-go').textContent = done ? 'Try again' : state.checkpoint ? 'Resume checkpoint' : 'Start checkpoint';
  $('#cp-go').addEventListener('click', () => {
    if (!state.checkpoint || state.checkpoint.finishedAt) state.checkpoint = { course: 'checkpoint', day: 1, answers: [], choice: null, mode: 'untimed', minutes: 0, startedAt: Date.now(), timerStartedAt: null };
    save(); window.Nav.go('quiz', { source: 'checkpoint' });
  });
};

/* ---------- Account ---------- */
const planOf = () => PLANS.find(p => p.id === state.user.plan) || PLANS[0];
const planLabel = () => state.user.school ? 'School membership' : `${planOf().title} membership`;
const fmtTime = t => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const renderAccount = () => {
  $('#account-plan').textContent = planLabel();
  $('#account-school-group').hidden = !state.user.school;
  $('#logout-confirm').addEventListener('click', () => window.Nav.go('login'));
  $('#delete-form').addEventListener('submit', e => { e.preventDefault(); resetDemo(); window.Nav.go('welcome'); });
  $('#restart-demo').addEventListener('click', () => { resetDemo(); window.Nav.go('welcome'); });
  $('#reminder-summary').textContent = state.notif.reminder ? `Daily reminder at ${fmtTime(state.notif.time)}` : 'Reminders off';
};
const renderProfile = () => {
  const f = $('#profile-form');
  $('#profile-role').textContent = state.user.school ? 'School-provided access' : 'Individual student';
  f.name.value = state.user.name; f.prep.value = state.user.prep in PREP ? state.user.prep : '';
  $('#face-id').checked = state.user.faceId;
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!fieldError(f.name, f.name.value.trim() ? '' : 'Enter your name before saving.')) { f.name.focus(); return; }
    state.user.name = f.name.value.trim(); state.user.prep = f.prep.value; save(); shared();
    $('#profile-status').textContent = 'Account details saved.';
  });
  $('#face-id').addEventListener('change', e => { state.user.faceId = e.target.checked; save(); toast(e.target.checked ? 'Face ID sign-in on' : 'Face ID sign-in off'); });
};
const renderMembership = () => {
  const root = $('#membership');
  if (state.user.school) {
    root.innerHTML = `<section class="surface form-card" data-treatment="outline" aria-labelledby="sub-h"><div class="split"><h1 class="text-lg" id="sub-h">Your school access</h1><span class="badge" data-palette="secondary">School provided</span></div><p class="small muted">Your membership is provided by your school.</p><p class="font-semibold">Foundational knowledge</p><p class="small muted">No personal subscription or payment is required. Your school manages your cohort and access dates.</p><a class="button" data-variant="outline" href="${href('school')}">View my school${icon('arrow-right-regular')}</a></section>
      <section class="section" aria-labelledby="bill-h"><h2 id="bill-h">Billing</h2><p>Your school takes care of it.</p><div class="surface empty" data-treatment="outline">${icon('receipt-regular')}<h3>No personal invoices</h3><p>School-provided access does not require a payment method. Contact your school for questions about your enrollment.</p></div></section>`;
    return;
  }
  const plan = planOf(); const active = state.user.renews && P.get('renewal') !== 'off'; const b = state.billing;
  const countries = ['United States', 'Canada', 'United Kingdom', 'Australia', 'Other'];
  // Same composition as Checkout's order card, so the membership reads the same at payment and here.
  root.innerHTML = `<section class="order order--secondary" aria-labelledby="sub-h">
      <div class="order__head"><span class="order__icon">${icon('stack-regular')}</span><div class="order__plan"><p class="order__label">Your membership</p><h1 class="text-lg" id="sub-h">${esc(plan.title)}</h1></div><span class="badge" data-status="${active ? 'success' : 'warning'}">${active ? 'Active' : 'Ends at period end'}</span></div>
      <div class="order__total"><span>${active ? 'Renewal price' : 'Current plan'}</span><span class="order__amount"><strong>$${plan.price}</strong><span>/ ${plan.per}</span></span></div>
      <p class="order__renewal">${icon(active ? 'arrows-clockwise-regular' : 'info-regular')}<span>${active ? 'Renews automatically every ' + esc(plan.per) + '.' : 'Renewal off. Access continues to the end of this period.'}</span></p>
      <div class="order__actions"><button class="button" data-palette="secondary" type="button" data-open="plan-sheet">Change plan</button>${active ? '<button class="button--link" type="button" data-open="cancel-sheet">Cancel subscription</button>' : '<button class="button--link" type="button" id="resume-sub">Resume subscription</button>'}</div>
    </section>
    <section class="section" aria-labelledby="pay-h"><h2 id="pay-h">Payment method</h2><p>Used for your next renewal.</p>
      ${state.payment ? `<div class="list-group"><div class="list-row"><span class="list-row__icon">${icon('credit-card-regular')}</span><span class="list-row__body"><span class="list-row__title">Visa ending in 4242</span><span class="list-row__description">Sample card · Expires 12/2029</span></span><button class="button" data-variant="ghost" data-size="sm" type="button" data-open="card-sheet">Manage</button></div></div>`
        : `<div class="surface empty" data-treatment="outline">${icon('credit-card-regular')}<h3>No payment method connected</h3><p>Add a sample payment method to try this flow.</p><button class="button" data-variant="outline" type="button" data-open="add-card-sheet">Add payment method</button></div>`}
    </section>
    <section class="section" aria-labelledby="bd-h"><h2 id="bd-h">Billing details</h2><p>Shown on your invoices.</p>
      <form class="surface form-card" data-treatment="outline" id="billing-form" novalidate>
        <div class="field"><label class="field__label" for="b-name">Billing name <span aria-hidden="true">*</span></label><input class="field__control" id="b-name" name="name" autocomplete="name" required value="${esc(b.name)}" aria-describedby="b-name-error"><p class="field__error" id="b-name-error" hidden></p></div>
        <div class="field"><label class="field__label" for="b-email">Billing email <span aria-hidden="true">*</span></label><input class="field__control" type="email" id="b-email" name="email" autocomplete="email" required value="${esc(b.email)}" aria-describedby="b-email-error"><p class="field__error" id="b-email-error" hidden></p></div>
        <div class="field"><label class="field__label" for="b-street">Street address</label><input class="field__control" id="b-street" name="street" autocomplete="street-address" value="${esc(b.street)}"></div>
        <div class="split gap-2"><div class="field grow"><label class="field__label" for="b-city">City</label><input class="field__control" id="b-city" name="city" autocomplete="address-level2" value="${esc(b.city)}"></div><div class="field grow"><label class="field__label" for="b-postal">Postal code</label><input class="field__control" id="b-postal" name="postal" autocomplete="postal-code" value="${esc(b.postal)}"></div></div>
        <div class="field"><label class="field__label" for="b-country">Country</label><div class="select"><select class="field__control" id="b-country" name="country">${countries.map(x => `<option${x === b.country ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>
        <button class="button" type="submit">Save billing details</button><p class="small" id="billing-status" role="status"></p>
      </form>
    </section>
    <section class="section" aria-labelledby="inv-h"><h2 id="inv-h">Billing history</h2><p>Sample invoices. No payment was processed.</p>
      <ul class="list-group">${[['POC-DEMO-002', 'Sep 4, 2026'], ['POC-DEMO-001', 'Aug 4, 2026']].map(([id, date]) => `<li class="list-row"><span class="list-row__icon">${icon('receipt-regular')}</span><span class="list-row__body"><span class="list-row__title">${date} · $64.00</span><span class="list-row__description">Monthly membership · Paid (sample)</span></span><button class="button button--icon" data-variant="ghost" data-size="sm" type="button" data-invoice="${id}" data-date="${date}" aria-label="Download invoice ${id}">${icon('download-simple-regular')}</button></li>`).join('')}</ul>
    </section>`;
  $$('[data-open]', root).forEach(btn => btn.addEventListener('click', () => $('#' + btn.dataset.open).showModal()));
  $('#resume-sub')?.addEventListener('click', () => { state.user.renews = true; save(); toast('Subscription resumed in this prototype'); renderMembership(); });
  const form = $('#change-plan-form');
  form.innerHTML = `<fieldset class="stack gap-2"><legend>Billing frequency</legend>${PLANS.map(p => `<label class="option"><input type="radio" name="plan" value="${p.id}"${p.id === plan.id ? ' checked' : ''}><span class="option__body"><span class="option__title">${p.option}</span><span class="option__description">$${p.price} / ${p.per}</span></span></label>`).join('')}</fieldset><div class="dialog__actions"><button class="button" data-palette="secondary" data-size="lg" type="submit">Update plan</button><button class="button" data-variant="ghost" type="button" data-dialog-close>Keep current plan</button></div>`;
  $('[data-dialog-close]', form).onclick = () => form.closest('dialog').close();
  form.onsubmit = e => { e.preventDefault(); state.user.plan = form.plan.value; save(); form.closest('dialog').close(); toast('Plan updated in this prototype. No charge was made.'); renderMembership(); };
  $('#cancel-confirm').onclick = () => { state.user.renews = false; save(); $('#cancel-sheet').close(); toast('Renewal turned off'); renderMembership(); };
  $('#card-remove').onclick = () => { state.payment = false; save(); $('#card-sheet').close(); toast('Sample card removed'); renderMembership(); };
  $('#card-add').onclick = () => { state.payment = true; save(); $('#add-card-sheet').close(); toast('Sample card added'); renderMembership(); };
  $('#billing-form').onsubmit = e => {
    e.preventDefault(); const f = e.target;
    const ok = [fieldError(f.name, f.name.value.trim() ? '' : 'Enter a billing name.'), fieldError(f.email, validEmail(f.email.value) ? '' : 'Enter a billing email like you@school.edu.')].every(Boolean);
    if (!ok) { $('[aria-invalid="true"]', f).focus(); return; }
    Object.assign(state.billing, { name: f.name.value.trim(), email: f.email.value.trim(), street: f.street.value, city: f.city.value, postal: f.postal.value, country: f.country.value }); save();
    $('#billing-status').textContent = 'Billing details saved.';
  };
  $$('[data-invoice]', root).forEach(btn => btn.addEventListener('click', () => {
    const text = `PharmOfCourse — sample invoice ${btn.dataset.invoice}\nDate: ${btn.dataset.date}\nBilled to: ${b.name} <${b.email}>\nMonthly membership · $64.00\nStatus: Paid (sample — no payment was processed)\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = `${btn.dataset.invoice}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }));
};
const renderNotifications = () => {
  const f = $('#notif-form'); const n = state.notif;
  const denied = P.get('permission') === 'denied';
  $('#notif-denied').hidden = !denied;
  $$('input, select, button', f).forEach(el => { el.disabled = denied; });
  f.reminder.checked = n.reminder && !denied; f.time.value = n.time; f.school.checked = n.school && !denied; f.summary.checked = n.summary && !denied;
  $$('[name="days"]', f).forEach(b => b.setAttribute('aria-pressed', String(n.days.includes(Number(b.value)))));
  const sync = () => { $('#reminder-detail').hidden = !f.reminder.checked; };
  sync();
  f.addEventListener('change', () => { n.reminder = f.reminder.checked; n.time = f.time.value; n.school = f.school.checked; n.summary = f.summary.checked; save(); sync(); });
  $$('[name="days"]', f).forEach(b => b.addEventListener('click', () => { const v = Number(b.value); n.days = n.days.includes(v) ? n.days.filter(x => x !== v) : [...n.days, v]; b.setAttribute('aria-pressed', String(n.days.includes(v))); save(); }));
  $('#open-settings')?.addEventListener('click', () => toast('Opens iOS Settings in the app'));
};

/* ---------- Entry: welcome, sign-in, sign-up, reset ---------- */
const renderWelcome = () => {
  const track = $('#welcome-track'); const slides = $$('.welcome-slide', track); const dots = $$('.welcome-dots span');
  const next = $('#welcome-next'); const finalActions = $('#welcome-final');
  let current = 0;
  const set = i => {
    current = i;
    dots.forEach((d, k) => d.toggleAttribute('data-active', k === i));
    const last = i === slides.length - 1;
    next.hidden = last; finalActions.hidden = !last;
    document.body.dataset.slide = String(i + 1);
  };
  const go = i => slides[i].scrollIntoView({ behavior: window.Nav.still ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(slides.indexOf(e.target)); }), { root: track, threshold: .6 });
    slides.forEach(s => io.observe(s));
  }
  const start = Math.min(slides.length, Math.max(1, Number(P.get('slide')) || 1)) - 1;
  set(start); if (start) requestAnimationFrame(() => { track.scrollLeft = track.clientWidth * start; });
  next.addEventListener('click', () => go(Math.min(current + 1, slides.length - 1)));
  // The first screen's main action resets the demo.
  $('#welcome-create').addEventListener('click', e => { resetDemo(); });
};
const fieldError = (input, message) => {
  const err = document.getElementById(input.id + '-error');
  input.toggleAttribute('aria-invalid', Boolean(message)); if (message) input.setAttribute('aria-invalid', 'true');
  if (err) { err.textContent = message || ''; err.hidden = !message; }
  return !message;
};
const validEmail = v => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
const wirePasswordToggles = () => $$('[data-toggle-password]').forEach(b => b.addEventListener('click', () => {
  const input = document.getElementById(b.getAttribute('aria-controls')); const show = input.type === 'password';
  input.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', String(show)); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  b.innerHTML = icon(show ? 'eye-slash-regular' : 'eye-regular');
}));
const renderLogin = () => {
  wirePasswordToggles();
  const f = $('#login-form');
  if (P.get('error') === 'invalid') { $('#login-alert').hidden = false; f.email.value = 'alex.morgan@example.edu'; }
  f.addEventListener('submit', e => {
    e.preventDefault();
    const ok = [fieldError(f.email, !f.email.value ? 'Enter your email address.' : !validEmail(f.email.value) ? 'Enter an email like you@school.edu.' : ''), fieldError(f.password, f.password.value ? '' : 'Enter your password.')].every(Boolean);
    if (!ok) { $('[aria-invalid="true"]', f).focus(); return; }
    $('#login-submit').setAttribute('aria-busy', 'true');
    state.user.email = f.email.value; save();
    window.Nav.advance(() => window.Nav.go('home'), 500) ?? window.Nav.go('home');
  });
};
const renderSignup = () => {
  wirePasswordToggles();
  const f = $('#signup-form');
  const invited = P.get('invite') === 'school';
  $('#invite-banner').hidden = !invited; $('#invite-link').hidden = invited;
  if (P.get('error') === 'email') { f.email.value = 'alex.morgan@example.edu'; fieldError(f.email, 'An account already uses this email. Log in instead, or use another email.'); }
  f.addEventListener('submit', e => {
    e.preventDefault();
    const ok = [fieldError(f.email, !validEmail(f.email.value) ? 'Enter an email like you@school.edu.' : ''), fieldError(f.password, f.password.value.length < 8 ? 'Use at least 8 characters.' : ''), fieldError(f.terms, f.terms.checked ? '' : 'Agree to the terms to continue.')].every(Boolean);
    if (!ok) { $('[aria-invalid="true"]', f).focus(); return; }
    resetDemo(); state.user.email = f.email.value; state.user.school = invited; state.user.plan = invited ? 'school' : ''; state.user.name = ''; save();
    window.Nav.go('verify-email', invited ? { invite: 'school' } : {});
  });
};
const renderVerify = () => {
  $('#verify-email').textContent = state.user.email;
  $('#verify-continue').setAttribute('href', window.Nav.route(state.user.school || P.get('invite') === 'school' ? 'setup' : 'plans'));
  $('#verify-resend').addEventListener('click', () => toast('We sent another link'));
};
const renderPlans = () => {
  const f = $('#plans-form');
  if (P.get('plan')) { const r = $(`input[value="${P.get('plan')}"]`, f); if (r) r.checked = true; }
  const sync = () => { const p = PLANS.find(x => x.id === f.plan.value); $('#plans-go').disabled = !p; $('#plans-go').innerHTML = p ? `Continue with ${p.option}${icon('arrow-right-regular')}` : `Choose a plan to continue`; };
  f.addEventListener('change', sync); sync();
  f.addEventListener('submit', e => { e.preventDefault(); state.user.plan = f.plan.value; save(); window.Nav.go('checkout'); });
};
const renderCheckout = () => {
  const plan = PLANS.find(p => p.id === (P.get('plan') || state.user.plan)) || PLANS[1];
  $$('[data-plan-title]').forEach(el => { el.textContent = `${plan.title} membership`; });
  $$('[data-plan-price]').forEach(el => { el.textContent = `$${plan.price}`; });
  $$('[data-plan-every]').forEach(el => { el.textContent = plan.every; });
  $$('[data-plan-badge]').forEach(el => { el.textContent = plan.badge; });
  $$('[data-plan-amount]').forEach(el => { el.textContent = `$${plan.price.toFixed(2)}`; });
  const f = $('#checkout-form'); const btn = $('#pay');
  btn.innerHTML = `Pay $${plan.price} and start${icon('arrow-right-regular')}`;
  if (P.get('state') === 'declined') $('#checkout-alert').hidden = false;
  if (P.get('state') === 'submitting') { btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.textContent = 'Confirming payment…'; }
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!fieldError(f.consent, f.consent.checked ? '' : 'Confirm the recurring charge to continue.')) { f.consent.focus(); return; }
    btn.setAttribute('aria-busy', 'true'); btn.disabled = true; btn.textContent = 'Confirming payment…';
    window.Nav.advance(() => window.Nav.go('setup'), 900) ?? window.Nav.go('setup');
  });
};
// Account setup in three steps (as in the web app): name → preparation stage → review.
const renderSetup = () => {
  const f = $('#setup-form');
  if (state.user.name) f.name.value = state.user.name;
  if (P.get('error') === 'name') { f.name.value = ''; fieldError(f.name, 'Enter the name you’d like us to use.'); }
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!fieldError(f.name, f.name.value.trim() ? '' : 'Enter the name you’d like us to use.')) { f.name.focus(); return; }
    state.user.name = f.name.value.trim(); save(); window.Nav.go('setup-stage');
  });
};
const renderSetupStage = () => {
  const f = $('#stage-form');
  const current = $(`input[value="${state.user.prep}"]`, f); if (current) current.checked = true;
  f.addEventListener('submit', e => { e.preventDefault(); state.user.prep = f.prep.value || ''; save(); window.Nav.go('setup-review'); });
  $('#stage-skip').addEventListener('click', () => { state.user.prep = ''; save(); window.Nav.go('setup-review'); });
};
const renderSetupReview = () => {
  $('#review-name').textContent = state.user.name || 'Not added yet';
  $('#review-prep').textContent = PREP[state.user.prep || ''];
};
const renderAllSet = () => {
  $('#allset-plan').textContent = planLabel();
  $('#allset-prep').textContent = PREP[state.user.prep || ''];
};
const renderForgot = () => {
  const f = $('#forgot-form');
  f.addEventListener('submit', e => { e.preventDefault(); if (!fieldError(f.email, validEmail(f.email.value) ? '' : 'Enter the email you use to log in.')) { f.email.focus(); return; } state.signup.resetEmail = f.email.value; save(); window.Nav.go('reset-sent'); });
};
const renderResetSent = () => { $('#reset-email').textContent = state.signup.resetEmail || state.user.email; $('#reset-resend').addEventListener('click', () => toast('We sent another link')); };
const renderNewPassword = () => {
  wirePasswordToggles();
  const f = $('#newpass-form');
  if (P.get('error') === 'mismatch') { f.password.value = 'study-plan-24'; f.confirm.value = 'study-plan-2'; fieldError(f.confirm, "These passwords don't match."); }
  const rule = () => $('#rule-length').toggleAttribute('data-met', f.password.value.length >= 8);
  f.password.addEventListener('input', rule); rule();
  f.addEventListener('submit', e => {
    e.preventDefault();
    const ok = [fieldError(f.password, f.password.value.length < 8 ? 'Use at least 8 characters.' : ''), fieldError(f.confirm, f.confirm.value !== f.password.value ? "These passwords don't match." : '')].every(Boolean);
    if (!ok) { $('[aria-invalid="true"]', f).focus(); return; }
    window.Nav.go('password-updated');
  });
};

const PAGES = { home: renderHome, curriculum: renderCurriculum, session: renderSession, 'quiz-prep': renderQuizPrep, quiz: renderQuiz, result: renderResult, progress: renderProgress, notes: renderNotes, school: renderSchool, checkpoint: renderCheckpoint, account: renderAccount, profile: renderProfile, membership: renderMembership, notifications: renderNotifications, welcome: renderWelcome, login: renderLogin, signup: renderSignup, 'verify-email': renderVerify, plans: renderPlans, checkout: renderCheckout, setup: renderSetup, 'setup-stage': renderSetupStage, 'setup-review': renderSetupReview, 'all-set': renderAllSet, forgot: renderForgot, 'reset-sent': renderResetSent, 'new-password': renderNewPassword };
(PAGES[document.body.dataset.page] || (() => {}))();
shared();
})();
