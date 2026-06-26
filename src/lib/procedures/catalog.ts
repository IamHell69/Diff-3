// Six seed procedures. Deterministic — content authored to mirror DOPS rubrics.
// Keep steps concise; each step has 3-4 options where exactly one is best.

import type { ProcedureDefinition } from "./types";

const lumbarPuncture: ProcedureDefinition = {
  id: "lumbar-puncture",
  name: "Lumbar Puncture",
  shortName: "LP",
  category: "diagnostic",
  indication: "Suspected meningitis, SAH (CT-negative), or CSF sampling.",
  description:
    "Diagnostic lumbar puncture in the L3–L4 interspace under aseptic technique.",
  estimatedMinutes: 8,
  difficulty: 3,
  steps: [
    {
      id: "lp-consent",
      phase: "consent",
      prompt: "Patient with suspected meningitis. What do you do first?",
      options: [
        { id: "a", label: "Obtain written informed consent, explain risks (headache, bleeding, infection, nerve injury).", weight: 10, feedback: "Correct. Consent before any invasive procedure." },
        { id: "b", label: "Verbal consent only — patient looks unwell, no time.", weight: 2, feedback: "Suboptimal. Written consent is the standard unless truly emergent and patient lacks capacity." },
        { id: "c", label: "Skip consent and proceed.", weight: 0, criticalFail: true, feedback: "Critical fail. No consent = battery. Always document capacity and consent.", complication: "Consent omitted" },
      ],
    },
    {
      id: "lp-contra",
      phase: "consent",
      prompt: "Before LP, what must you exclude?",
      options: [
        { id: "a", label: "Raised intracranial pressure (focal signs, papilloedema) — CT head if any concern.", weight: 10, feedback: "Correct. LP with raised ICP risks coning." },
        { id: "b", label: "Only check INR and platelets.", weight: 4, feedback: "Coagulation matters but ICP and focal neuro signs are the absolute contraindication." },
        { id: "c", label: "Nothing — proceed immediately.", weight: 0, criticalFail: true, feedback: "Critical fail. LP with raised ICP can cause cerebellar herniation.", complication: "Coning risk ignored" },
      ],
    },
    {
      id: "lp-checklist",
      phase: "checklist",
      prompt: "WHO-style pause: confirm patient, site, indication, allergies.",
      options: [
        { id: "a", label: "Perform pre-procedure pause with assistant; document.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Skip — you remember the patient.", weight: 0, feedback: "Always perform a documented pause." },
      ],
    },
    {
      id: "lp-position",
      phase: "anatomy",
      prompt: "How do you position the patient?",
      options: [
        { id: "a", label: "Left lateral decubitus, knees to chest, back flexed at edge of bed.", weight: 10, feedback: "Correct — opens interspinous spaces." },
        { id: "b", label: "Supine, flat.", weight: 0, feedback: "Wrong — spine cannot be palpated or accessed." },
        { id: "c", label: "Sitting, leaning forward over a table.", weight: 7, feedback: "Acceptable alternative for difficult anatomy; opening pressure not measurable." },
      ],
    },
    {
      id: "lp-landmark",
      phase: "anatomy",
      prompt: "Which interspace do you choose?",
      options: [
        { id: "a", label: "L3–L4 (level of iliac crests, below conus medullaris).", weight: 10, feedback: "Correct." },
        { id: "b", label: "L1–L2.", weight: 0, criticalFail: true, feedback: "Risk of spinal cord injury — conus typically ends at L1.", complication: "Cord injury risk" },
        { id: "c", label: "L4–L5.", weight: 8, feedback: "Acceptable — safe alternative." },
      ],
    },
    {
      id: "lp-asepsis",
      phase: "prep",
      prompt: "Sterile prep:",
      options: [
        { id: "a", label: "Hand hygiene, sterile gloves, gown, mask, chlorhexidine prep, sterile drape.", weight: 10, feedback: "Correct full asepsis." },
        { id: "b", label: "Clean gloves and alcohol swab only.", weight: 0, criticalFail: true, feedback: "Critical fail — infection risk including iatrogenic meningitis.", complication: "Breach of sterility" },
      ],
    },
    {
      id: "lp-anaesth",
      phase: "technique",
      prompt: "Local anaesthesia:",
      options: [
        { id: "a", label: "Infiltrate 2–3 mL of 1% lidocaine subcutaneously and along the track.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Skip — the needle is thin.", weight: 1, feedback: "Patients tolerate poorly; expect movement and failed attempt." },
      ],
    },
    {
      id: "lp-needle",
      phase: "technique",
      prompt: "Spinal needle insertion:",
      options: [
        { id: "a", label: "Insert 22G atraumatic needle midline, bevel parallel to dural fibres, angled toward umbilicus; advance until 'give'.", weight: 10, feedback: "Correct. Atraumatic needle reduces post-LP headache." },
        { id: "b", label: "Insert 18G cutting needle perpendicular to skin, advance fast.", weight: 1, feedback: "Higher headache rate, risk of traumatic tap.", complication: "Traumatic tap" },
      ],
    },
    {
      id: "lp-pressure",
      phase: "technique",
      prompt: "CSF flows freely. Next step:",
      options: [
        { id: "a", label: "Measure opening pressure with manometer (patient legs extended), then collect 4 tubes ~1 mL each.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Collect 10 mL from one tube and remove.", weight: 4, feedback: "Loses opening pressure and tube-specific tests; volume excessive." },
      ],
    },
    {
      id: "lp-post",
      phase: "post",
      prompt: "After removing needle:",
      options: [
        { id: "a", label: "Reinsert stylet before withdrawal, apply dressing, lie patient flat 1 hour, encourage fluids.", weight: 8, feedback: "Correct. Stylet reduces nerve filament traction and post-LP headache." },
        { id: "b", label: "Withdraw needle quickly, sit patient up immediately.", weight: 2, feedback: "Increases post-LP headache." },
      ],
    },
    {
      id: "lp-docs",
      phase: "documentation",
      prompt: "Documentation:",
      options: [
        { id: "a", label: "Document indication, consent, attempts, opening pressure, tubes sent, complications.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Write 'LP done'.", weight: 1, feedback: "Insufficient." },
      ],
    },
  ],
};

const chestDrain: ProcedureDefinition = {
  id: "chest-drain",
  name: "Chest Drain (Seldinger)",
  shortName: "Chest Drain",
  category: "therapeutic",
  indication: "Pneumothorax, pleural effusion, empyema, haemothorax.",
  description:
    "Seldinger small-bore intercostal drain in the safe triangle.",
  estimatedMinutes: 12,
  difficulty: 4,
  steps: [
    {
      id: "cd-side",
      phase: "consent",
      prompt: "Patient with right tension pneumothorax (decompressed). Consent obtained. Which side do you drain?",
      options: [
        { id: "a", label: "Right side — confirm with imaging and 'sign-the-site' marking.", weight: 10, feedback: "Correct — never-event prevention." },
        { id: "b", label: "Left side — that's where most pneumothoraces are.", weight: 0, criticalFail: true, feedback: "Wrong-side procedure — sentinel never-event.", complication: "Wrong-side procedure" },
      ],
    },
    {
      id: "cd-triangle",
      phase: "anatomy",
      prompt: "Where is the 'safe triangle'?",
      options: [
        { id: "a", label: "Anterior border of latissimus dorsi, lateral border of pectoralis major, line above the 5th intercostal space, apex below axilla.", weight: 10, feedback: "Correct." },
        { id: "b", label: "2nd intercostal space, mid-clavicular line.", weight: 4, feedback: "That's needle decompression, not chest drain insertion." },
        { id: "c", label: "Anywhere on the chest wall.", weight: 0, criticalFail: true, feedback: "Risk of liver/spleen/heart injury.", complication: "Organ injury risk" },
      ],
    },
    {
      id: "cd-asepsis",
      phase: "prep",
      prompt: "Asepsis:",
      options: [
        { id: "a", label: "Full sterile: gown, gloves, mask, drape, chlorhexidine.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Sterile gloves only.", weight: 0, criticalFail: true, feedback: "Empyema risk.", complication: "Sterility breach" },
      ],
    },
    {
      id: "cd-anaesth",
      phase: "technique",
      prompt: "Local anaesthetic technique:",
      options: [
        { id: "a", label: "Infiltrate skin, then aim just above the upper border of the lower rib of the chosen space, aspirating as you go until air/fluid returns.", weight: 10, feedback: "Correct — neurovascular bundle runs under the rib." },
        { id: "b", label: "Infiltrate skin, then aim just under the lower border of the upper rib.", weight: 0, criticalFail: true, feedback: "Risks intercostal vessel/nerve injury.", complication: "Intercostal vessel injury" },
      ],
    },
    {
      id: "cd-seldinger",
      phase: "technique",
      prompt: "Seldinger needle returns air. Next:",
      options: [
        { id: "a", label: "Pass guidewire through needle, remove needle, dilate, advance drain over wire, then remove wire.", weight: 10, feedback: "Correct Seldinger sequence." },
        { id: "b", label: "Push the drain directly through the needle.", weight: 0, criticalFail: true, feedback: "Shears the catheter — embolus risk.", complication: "Catheter shear" },
      ],
    },
    {
      id: "cd-secure",
      phase: "post",
      prompt: "Securing the drain:",
      options: [
        { id: "a", label: "Anchor suture, omental tag, transparent dressing, connect to underwater seal below patient level.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Tape it to the skin and clamp the tube.", weight: 0, criticalFail: true, feedback: "Clamping a draining pneumothorax can re-tension.", complication: "Tension pneumothorax risk" },
      ],
    },
    {
      id: "cd-xray",
      phase: "post",
      prompt: "Post-procedure check:",
      options: [
        { id: "a", label: "Erect chest X-ray to confirm position and lung re-expansion.", weight: 8, feedback: "Correct." },
        { id: "b", label: "No imaging needed.", weight: 0, feedback: "Always image after drain insertion." },
      ],
    },
    {
      id: "cd-docs",
      phase: "documentation",
      prompt: "Documentation:",
      options: [
        { id: "a", label: "Document indication, consent, side, size of drain, swing/bubble, post-procedure imaging.", weight: 6, feedback: "Correct." },
        { id: "b", label: "'Drain in.'", weight: 1, feedback: "Insufficient." },
      ],
    },
  ],
};

const abg: ProcedureDefinition = {
  id: "abg",
  name: "Arterial Blood Gas",
  shortName: "ABG",
  category: "diagnostic",
  indication: "Acute respiratory failure, acid-base assessment.",
  description: "Radial artery puncture for arterial blood gas sampling.",
  estimatedMinutes: 5,
  difficulty: 2,
  steps: [
    {
      id: "abg-consent",
      phase: "consent",
      prompt: "Patient is breathless. First step:",
      options: [
        { id: "a", label: "Explain procedure, gain verbal consent, warn re pain.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Just take the sample.", weight: 0, feedback: "Consent required." },
      ],
    },
    {
      id: "abg-allen",
      phase: "anatomy",
      prompt: "Before radial puncture:",
      options: [
        { id: "a", label: "Perform modified Allen's test to confirm ulnar collateral flow.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Not necessary.", weight: 2, feedback: "Skipping risks ischaemia if radial occludes." },
      ],
    },
    {
      id: "abg-position",
      phase: "anatomy",
      prompt: "Positioning:",
      options: [
        { id: "a", label: "Wrist extended ~30° over a rolled towel, palm up.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Wrist fully flexed.", weight: 0, feedback: "Reduces palpability and increases failure." },
      ],
    },
    {
      id: "abg-asepsis",
      phase: "prep",
      prompt: "Prep:",
      options: [
        { id: "a", label: "Alcohol/chlorhexidine swab, sterile gloves, heparinised syringe (or pre-heparinised cartridge), 23G needle.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Standard venous syringe with no heparin.", weight: 0, feedback: "Sample will clot." },
      ],
    },
    {
      id: "abg-technique",
      phase: "technique",
      prompt: "Needle insertion:",
      options: [
        { id: "a", label: "Palpate pulse, insert at 30–45° toward pulsation, advance until flashback; let arterial pressure fill syringe.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Aspirate forcefully with the plunger.", weight: 2, feedback: "Distorts gas values, risks venous sample." },
        { id: "c", label: "Insert at 90°, deep stab.", weight: 0, criticalFail: true, feedback: "Risks transfixion and haematoma.", complication: "Radial transfixion" },
      ],
    },
    {
      id: "abg-post",
      phase: "post",
      prompt: "After withdrawal:",
      options: [
        { id: "a", label: "Firm pressure ≥3 minutes (5 if anticoagulated), expel air, cap, analyse promptly.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Quick swab and walk away.", weight: 0, feedback: "Haematoma risk.", complication: "Haematoma" },
      ],
    },
    {
      id: "abg-docs",
      phase: "documentation",
      prompt: "Documentation:",
      options: [
        { id: "a", label: "Record FiO₂ at time of sample, site, complications, result interpretation.", weight: 6, feedback: "Correct — FiO₂ is essential for interpretation." },
        { id: "b", label: "Result only.", weight: 1, feedback: "Cannot interpret without FiO₂." },
      ],
    },
  ],
};

const cannula: ProcedureDefinition = {
  id: "iv-cannula",
  name: "Peripheral IV Cannulation",
  shortName: "IV Cannula",
  category: "access",
  indication: "IV fluids, medications, blood sampling.",
  description: "Peripheral venous cannulation of the dorsum or forearm.",
  estimatedMinutes: 5,
  difficulty: 1,
  steps: [
    {
      id: "iv-consent",
      phase: "consent",
      prompt: "First:",
      options: [
        { id: "a", label: "Introduce yourself, confirm patient ID, explain procedure, verbal consent.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Start without speaking.", weight: 0, feedback: "Identification and consent are mandatory." },
      ],
    },
    {
      id: "iv-ppe",
      phase: "prep",
      prompt: "PPE & prep:",
      options: [
        { id: "a", label: "Hand hygiene, clean gloves, tray with cannula, tourniquet, alcohol wipe, dressing, flush.", weight: 8, feedback: "Correct." },
        { id: "b", label: "No gloves.", weight: 0, criticalFail: true, feedback: "Sharps + blood exposure.", complication: "Sharps exposure" },
      ],
    },
    {
      id: "iv-site",
      phase: "anatomy",
      prompt: "Choose site:",
      options: [
        { id: "a", label: "Non-dominant arm, dorsum of hand or forearm, avoid joints, AV fistula side, lymphoedema side.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Antecubital fossa for routine fluids.", weight: 4, feedback: "Acceptable for emergencies; restricts movement long-term." },
      ],
    },
    {
      id: "iv-asepsis",
      phase: "prep",
      prompt: "Skin prep:",
      options: [
        { id: "a", label: "2% chlorhexidine/70% alcohol, allow to dry 30 seconds, don't re-palpate.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Wipe and immediately stab.", weight: 2, feedback: "Antiseptic needs contact time." },
      ],
    },
    {
      id: "iv-technique",
      phase: "technique",
      prompt: "Insertion:",
      options: [
        { id: "a", label: "Anchor vein, insert bevel up at 15–30°, advance until flashback, lower angle, advance cannula off needle.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Insert at 90°, push hard.", weight: 0, feedback: "Will transfix vein.", complication: "Vein transfixion" },
      ],
    },
    {
      id: "iv-secure",
      phase: "post",
      prompt: "After insertion:",
      options: [
        { id: "a", label: "Release tourniquet BEFORE removing needle, dispose sharp into sharps bin, flush, secure dressing.", weight: 10, feedback: "Correct — order matters." },
        { id: "b", label: "Remove needle first, then release tourniquet.", weight: 2, feedback: "Causes blood spillage." },
        { id: "c", label: "Recap needle.", weight: 0, criticalFail: true, feedback: "Needle-stick injury risk.", complication: "Needle-stick risk" },
      ],
    },
    {
      id: "iv-docs",
      phase: "documentation",
      prompt: "Documentation:",
      options: [
        { id: "a", label: "Document gauge, site, date/time, VIP score baseline.", weight: 6, feedback: "Correct." },
        { id: "b", label: "Nothing.", weight: 0, feedback: "Cannula audit & infection prevention require documentation." },
      ],
    },
  ],
};

const catheter: ProcedureDefinition = {
  id: "urinary-catheter",
  name: "Male Urinary Catheterisation",
  shortName: "Catheter",
  category: "access",
  indication: "Acute urinary retention, monitoring fluid balance.",
  description: "Insertion of indwelling Foley catheter under aseptic technique.",
  estimatedMinutes: 8,
  difficulty: 2,
  steps: [
    {
      id: "cath-consent",
      phase: "consent",
      prompt: "First step:",
      options: [
        { id: "a", label: "Explain indication, gain verbal consent, offer chaperone.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Proceed silently.", weight: 0, feedback: "Consent and chaperone are mandatory." },
      ],
    },
    {
      id: "cath-asepsis",
      phase: "prep",
      prompt: "Prep:",
      options: [
        { id: "a", label: "Sterile field, sterile gloves, catheter pack, lidocaine gel, syringe of sterile water for balloon, drainage bag.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Clean gloves, no sterile field.", weight: 0, criticalFail: true, feedback: "CAUTI risk.", complication: "Asepsis breach" },
      ],
    },
    {
      id: "cath-clean",
      phase: "prep",
      prompt: "Cleaning the meatus:",
      options: [
        { id: "a", label: "Retract foreskin (if present), clean glans with sterile saline/antiseptic from meatus outward.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Wipe from base toward tip.", weight: 0, feedback: "Contaminates meatus." },
      ],
    },
    {
      id: "cath-lido",
      phase: "technique",
      prompt: "Anaesthetic gel:",
      options: [
        { id: "a", label: "Instil 10 mL of 2% lidocaine gel into urethra, occlude meatus, wait 3–5 min.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Apply gel to catheter tip only.", weight: 2, feedback: "Inadequate anaesthesia, urethral trauma risk." },
      ],
    },
    {
      id: "cath-insert",
      phase: "technique",
      prompt: "Catheter insertion:",
      options: [
        { id: "a", label: "Hold penis perpendicular, insert catheter fully to the bifurcation, wait for urine return.", weight: 10, feedback: "Correct — insert all the way to avoid inflating balloon in urethra." },
        { id: "b", label: "Inflate balloon as soon as you feel resistance.", weight: 0, criticalFail: true, feedback: "Urethral rupture if balloon inflated in urethra.", complication: "Urethral injury" },
      ],
    },
    {
      id: "cath-balloon",
      phase: "technique",
      prompt: "Once urine flows:",
      options: [
        { id: "a", label: "Inflate balloon with 10 mL sterile water, withdraw gently until resistance.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Inflate with 30 mL of air.", weight: 0, feedback: "Air absorbs, wrong volume.", complication: "Balloon failure" },
      ],
    },
    {
      id: "cath-foreskin",
      phase: "post",
      prompt: "Critical post-procedure step:",
      options: [
        { id: "a", label: "Replace foreskin over glans.", weight: 10, feedback: "Correct — failure causes paraphimosis." },
        { id: "b", label: "Leave foreskin retracted.", weight: 0, criticalFail: true, feedback: "Paraphimosis is a urological emergency.", complication: "Paraphimosis" },
      ],
    },
    {
      id: "cath-docs",
      phase: "documentation",
      prompt: "Documentation:",
      options: [
        { id: "a", label: "Document size, residual volume, urine colour, balloon volume.", weight: 6, feedback: "Correct." },
        { id: "b", label: "'Catheter in.'", weight: 1, feedback: "Insufficient." },
      ],
    },
  ],
};

const suturing: ProcedureDefinition = {
  id: "suturing",
  name: "Simple Interrupted Suture",
  shortName: "Suture",
  category: "soft-tissue",
  indication: "Closure of a clean, linear laceration.",
  description: "Simple interrupted suture of a clean superficial laceration.",
  estimatedMinutes: 10,
  difficulty: 2,
  steps: [
    {
      id: "su-consent",
      phase: "consent",
      prompt: "Patient with 4 cm clean forearm laceration. Step 1:",
      options: [
        { id: "a", label: "Explain procedure, risks (scar, infection, sensory change), gain consent, check tetanus status.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Suture without further history.", weight: 0, feedback: "Tetanus and allergies must be checked." },
      ],
    },
    {
      id: "su-explore",
      phase: "prep",
      prompt: "Wound exploration:",
      options: [
        { id: "a", label: "Examine for tendon/nerve/vascular injury, foreign body; irrigate copiously with saline.", weight: 10, feedback: "Correct." },
        { id: "b", label: "Skin closure only without inspecting depth.", weight: 0, criticalFail: true, feedback: "Missed tendon/nerve injury.", complication: "Missed deep injury" },
      ],
    },
    {
      id: "su-asepsis",
      phase: "prep",
      prompt: "Asepsis:",
      options: [
        { id: "a", label: "Hand hygiene, sterile gloves, sterile drape, chlorhexidine prep around wound (avoid in-wound use).", weight: 8, feedback: "Correct." },
        { id: "b", label: "Pour chlorhexidine into wound.", weight: 0, feedback: "Cytotoxic to tissue." },
      ],
    },
    {
      id: "su-anaesth",
      phase: "technique",
      prompt: "Local anaesthetic:",
      options: [
        { id: "a", label: "1% lidocaine without adrenaline for forearm, infiltrate wound edges, test sensation.", weight: 8, feedback: "Correct." },
        { id: "b", label: "Adrenaline-containing solution into a digit.", weight: 0, criticalFail: true, feedback: "(Classical teaching — avoid in end-arteries; not relevant here but a major error pattern.)", complication: "Wrong anaesthetic agent" },
      ],
    },
    {
      id: "su-suture",
      phase: "technique",
      prompt: "Suture choice for forearm skin:",
      options: [
        { id: "a", label: "4-0 non-absorbable monofilament (e.g., nylon/prolene) on cutting needle.", weight: 10, feedback: "Correct." },
        { id: "b", label: "2-0 silk on round-body needle.", weight: 2, feedback: "Too thick, wrong needle." },
      ],
    },
    {
      id: "su-technique",
      phase: "technique",
      prompt: "Suture technique:",
      options: [
        { id: "a", label: "Enter perpendicular ~5 mm from edge, exit symmetrically on other side, evert edges, instrument tie.", weight: 10, feedback: "Correct — eversion gives best scar." },
        { id: "b", label: "Inverted edges, tight knots strangulating tissue.", weight: 0, feedback: "Causes necrosis and poor scar.", complication: "Wound edge necrosis" },
      ],
    },
    {
      id: "su-dressing",
      phase: "post",
      prompt: "Aftercare:",
      options: [
        { id: "a", label: "Non-adherent dressing, advise re wound care, signs of infection, removal at 7–10 days.", weight: 8, feedback: "Correct." },
        { id: "b", label: "No dressing, no instructions.", weight: 0, feedback: "Infection and dehiscence risk." },
      ],
    },
    {
      id: "su-docs",
      phase: "documentation",
      prompt: "Documentation:",
      options: [
        { id: "a", label: "Document mechanism, exploration findings, anaesthetic, sutures used, tetanus status, follow-up.", weight: 6, feedback: "Correct." },
        { id: "b", label: "'Sutured.'", weight: 1, feedback: "Insufficient." },
      ],
    },
  ],
};

export const PROCEDURES: ProcedureDefinition[] = [
  lumbarPuncture,
  chestDrain,
  abg,
  cannula,
  catheter,
  suturing,
];

export function getProcedure(id: string): ProcedureDefinition | undefined {
  return PROCEDURES.find((p) => p.id === id);
}
