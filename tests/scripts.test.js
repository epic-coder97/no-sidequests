const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const {
  REQUIRED_PATHS,
  validateSkillProject,
} = require("../scripts/validate-skill");
const {
  createLearningTopic,
  slugifyTopic,
} = require("../scripts/create-learning-topic");
const {
  auditReadmeText,
} = require("../scripts/readme-audit");
const {
  createMaterialFolder,
} = require("../scripts/create-material-folder");

function makeTempProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-sidequests-test-"));

  for (const requiredPath of REQUIRED_PATHS) {
    const fullPath = path.join(root, requiredPath);
    if (path.extname(requiredPath)) {
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, "content\n");
    } else {
      fs.mkdirSync(fullPath, { recursive: true });
      fs.writeFileSync(path.join(fullPath, ".keep"), "content\n");
    }
  }

  return root;
}

test("validateSkillProject reports missing required files", () => {
  const root = makeTempProject();
  fs.rmSync(path.join(root, "SKILL.md"));

  const result = validateSkillProject(root);

  assert.equal(result.ok, false);
  assert.deepEqual(result.missing, ["SKILL.md"]);
});

test("SKILL defines learner-led tangent handling and wrap-up behavior", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "SKILL.md"), "utf8");

  assert.match(skill, /## Tangent parking lot/);
  assert.match(skill, /If the learner explicitly asks about the tangent or chooses to switch topics, follow their lead instead of parking it/);
  assert.match(skill, /Show the parked list only when the learner pauses, wraps up, or finishes/);
});

test("SKILL activates for learning intent and has a direct-answer escape hatch", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "SKILL.md"), "utf8");
  const normalizedSkill = skill.toLowerCase();

  assert.ok(normalizedSkill.includes("## when not to use"));
  assert.ok(normalizedSkill.includes("quick factual lookups"));
  assert.ok(normalizedSkill.includes("skip the lesson"));
});

test("SKILL uses direct material-folder setup instead of a project npm script", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "SKILL.md"), "utf8");

  assert.ok(!skill.includes("npm run materials:new"));
  assert.ok(skill.includes("create the folder and starter files"));
  assert.ok(skill.includes("If file creation is not available"));
});

test("SKILL uses one topic notes file and a plain-chat resume card", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "SKILL.md"), "utf8");
  const normalizedSkill = skill.toLowerCase();

  assert.ok(normalizedSkill.includes("notes.md"));
  assert.ok(normalizedSkill.includes("resume card"));
  assert.ok(!normalizedSkill.includes("      plan.md"));
  assert.ok(!normalizedSkill.includes("      feedback.md"));
  assert.ok(!normalizedSkill.includes("      mistakes.md"));
  assert.ok(!normalizedSkill.includes("      review.md"));
});

test("Focus rules are defaults that adapt to the learner's request", () => {
  const skill = fs.readFileSync(path.join(__dirname, "..", "SKILL.md"), "utf8");
  const revision = fs.readFileSync(
    path.join(__dirname, "..", "workflows", "revision-session.md"),
    "utf8"
  );

  assert.ok(!skill.includes("120-300 words"));
  assert.ok(!skill.includes("ask exactly 5 questions"));
  assert.ok(!revision.includes("Ask exactly 5 questions"));
  assert.ok(skill.includes("Let the learner's request take precedence over Focus defaults."));
});

test("slugifyTopic creates stable learner-friendly slugs", () => {
  assert.equal(slugifyTopic("Bayes' Theorem From Scratch!"), "bayes-theorem-from-scratch");
});

test("createLearningTopic writes one notes file per topic", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-sidequests-learning-"));

  const result = createLearningTopic({
    root,
    topic: "Electric Current",
    goal: "simple intuition",
    date: "2026-09-24",
  });

  assert.equal(result.slug, "electric-current");
  assert.ok(fs.existsSync(path.join(result.topicPath, "notes.md")));
  assert.ok(!fs.existsSync(path.join(result.topicPath, "plan.md")));
  assert.ok(!fs.existsSync(path.join(result.topicPath, "feedback.md")));
  assert.ok(!fs.existsSync(path.join(result.topicPath, "mistakes.md")));
  assert.ok(!fs.existsSync(path.join(result.topicPath, "review.md")));

  const notesPath = path.join(result.topicPath, "notes.md");
  fs.writeFileSync(notesPath, "# Learner's notes\nKeep this content.");
  createLearningTopic({
    root,
    topic: "Electric Current",
    goal: "simple intuition",
    date: "2026-09-24",
  });
  assert.equal(fs.readFileSync(notesPath, "utf8"), "# Learner's notes\nKeep this content.");
});

test("createLearningTopic preserves prior entries in the learning index", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-sidequests-learning-index-"));

  createLearningTopic({
    root,
    topic: "Electric Current",
    date: "2026-09-24",
  });
  createLearningTopic({
    root,
    topic: "Linear Regression",
    date: "2026-09-25",
  });

  assert.match(
    fs.readFileSync(path.join(root, "learning", "index.md"), "utf8"),
    /electric-current: in progress -> learning\/topics\/2026-09-24-electric-current\//
  );
  assert.match(
    fs.readFileSync(path.join(root, "learning", "index.md"), "utf8"),
    /linear-regression: in progress -> learning\/topics\/2026-09-25-linear-regression\//
  );
});

test("auditReadmeText requires SEO sections and phrases", () => {
  const result = auditReadmeText("# No Sidequests\n\nInstall\n");

  assert.equal(result.ok, false);
  assert.ok(result.missingHeadings.includes("## What Is No Sidequests?"));
  assert.ok(result.missingPhrases.includes("AI tutoring skill"));
});

test("createMaterialFolder scaffolds a learner material folder", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "no-sidequests-materials-"));

  const result = createMaterialFolder({
    root,
    name: "CBSE Class 10 Science",
  });

  assert.equal(result.slug, "cbse-class-10-science");
  assert.ok(fs.existsSync(path.join(result.materialPath, "source.md")));
  assert.ok(fs.existsSync(path.join(result.materialPath, "notes.md")));
  assert.ok(fs.existsSync(path.join(result.materialPath, "questions.md")));
  assert.match(
    fs.readFileSync(path.join(result.materialPath, "README.md"), "utf8"),
    /Use No Sidequests to teach me from learning-materials\/cbse-class-10-science\//
  );
});
