import { computeSrs } from "../../packages/srs";

const golden = {
  title: "Sample RCT",
  abstract: "A randomized trial with ethics approval NCT01234567",
  authors: [{ name: "Dr Smith", affiliations: ["University"] }],
  references: [
    { raw: "ref1", doi: "10.1371/journal.pone.0223116", verified: true, retracted: false },
    { raw: "ref2", doi: "10.1038/nature12345", verified: true, retracted: false },
  ],
  declarations: {
    ethicsApproval: "IRB approved",
    trialRegistration: "NCT01234567",
    consent: "yes",
  },
  studyType: "RCT",
  consortComplete: 85,
  journalFitScore: 75,
};

const result = computeSrs(golden);
console.log("SRS Eval — golden-001");
console.log("Score:", result.score, "Gate:", result.gate);
console.log("Blockers:", result.blockers);
process.exit(result.gate === "BLOCK" ? 1 : 0);
