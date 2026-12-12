#!/usr/bin/env node

const fs = require("node:fs");
const path = require("node:path");

function slugifyTopic(topic) {
  return topic
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createLearningTopic({
  root = process.cwd(),
  topic,
  goal = "not specified",
  date = new Date().toISOString().slice(0, 10),
}) {
  if (!topic || !topic.trim()) {
    throw new Error("Topic is required.");
  }

  const slug = slugifyTopic(topic);
  const learningPath = path.join(root, "learning");
  const topicPath = path.join(learningPath, "topics", `${date}-${slug}`);

  fs.mkdirSync(topicPath, { recursive: true });

  const indexPath = path.join(learningPath, "index.md");
  const indexEntry = `- ${slug}: in progress -> learning/topics/${date}-${slug}/`;
  let index = fs.existsSync(indexPath)
    ? fs.readFileSync(indexPath, "utf8")
    : "# Learning Index\n\nTopics:\n";

  if (/^Active topic: .*/m.test(index)) {
    index = index.replace(/^Active topic: .*/m, `Active topic: ${slug}`);
  } else {
    index = `${index.trimEnd()}\n\nActive topic: ${slug}\n`;
  }
  if (!/^Topics:/m.test(index)) {
    index = `${index.trimEnd()}\n\nTopics:\n`;
  }
  if (!index.includes(indexEntry)) {
    index = `${index.trimEnd()}\n${indexEntry}\n`;
  }
  fs.writeFileSync(indexPath, index);

  const notesPath = path.join(topicPath, "notes.md");
  if (!fs.existsSync(notesPath)) {
    fs.writeFileSync(
      notesPath,
      `# ${topic}

Goal: ${goal}

## Progress

Current step: First mental model
Completed: none yet

## Feedback and weak spots

- None yet

## Review prompts

- None yet
`
    );
  }

  return {
    slug,
    topicPath,
  };
}

function main() {
  const [, , topic, goal] = process.argv;
  const result = createLearningTopic({ topic, goal });
  console.log(`Created learning topic: ${result.topicPath}`);
}

if (require.main === module) {
  main();
}

module.exports = {
  createLearningTopic,
  slugifyTopic,
};
