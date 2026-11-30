// Personal details are kept together because they describe the resume owner.
let profile = {
  name: "",
  email: "",
  phone: "",
  address: "",
  linkedin: "",
  github: "",
  summary: "",
  photo: "",
  showPhoto: true
};

// Each resume entry has the same four top-level properties.
// Its content can be text (Skills) or an object (Education, Projects, etc.).
let sections = [];
const STORAGE_KEY = "simpleResumeBuilderData";
let nextId = 1;

const entryTypes = {
  education: {
    title: "Education",
    fields: [
      ["title", "Degree or qualification"],
      ["organization", "School or college"],
      ["dates", "Years attended"],
      ["details", "Additional details"]
    ]
  },
  project: {
    title: "Project",
    fields: [
      ["title", "Project name"],
      ["organization", "Tools or technologies"],
      ["dates", "Project link (optional)"],
      ["details", "What did you build?"]
    ]
  },
  experience: {
    title: "Experience",
    fields: [
      ["title", "Job title"],
      ["organization", "Company or organization"],
      ["dates", "Dates worked"],
      ["details", "Responsibilities or achievements"]
    ]
  },
  certification: {
    title: "Certification or achievement",
    fields: [
      ["title", "Name"],
      ["organization", "Issuing organization"],
      ["dates", "Date received"],
      ["details", "Additional details"]
    ]
  }
};

const resumeForm = document.querySelector("#resume-form");
const saveStatus = document.querySelector("#save-status");

// Save the current resume in this browser.
function saveResume() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        profile: profile,
        sections: sections
      })
    );
    saveStatus.textContent = "Saved in this browser";
  } catch (error) {
    saveStatus.textContent = "Could not save in this browser";
  }
}

// Load saved data, or leave the page ready for a new resume.
function loadResume() {
  try {
    const savedText = localStorage.getItem(STORAGE_KEY);

    if (!savedText) {
      saveStatus.textContent = "No saved resume yet";
      return;
    }

    const savedData = JSON.parse(savedText);

    if (savedData.profile) {
      profile = { ...profile, ...savedData.profile };
    }

    if (Array.isArray(savedData.sections)) {
      sections = savedData.sections
        .filter(function (section) {
          return (
            section &&
            section.id &&
            (entryTypes[section.sectionType] ||
              section.sectionType === "skills")
          );
        })
        .map(function (section) {
          // Convert content from the earlier project version if it was plain text.
          if (
            section.sectionType !== "skills" &&
            typeof section.content === "string"
          ) {
            section.content = { details: section.content };
          } else if (section.sectionType !== "skills" && !section.content) {
            section.content = {};
          }

          if (
            section.sectionType === "skills" &&
            typeof section.content !== "string"
          ) {
            section.content = "";
          }

          return section;
        });
    }

    saveStatus.textContent = "Saved resume loaded";
  } catch (error) {
    profile = {
      name: "",
      email: "",
      phone: "",
      address: "",
      linkedin: "",
      github: "",
      summary: "",
      photo: "",
        showPhoto: true
    };
    sections = [];
    saveStatus.textContent = "Could not read saved data; starting fresh";
  }
}

// Put the saved personal details back into their form fields.
function fillFormFromSavedData() {
  document.querySelectorAll("[data-profile-field]").forEach(function (field) {
    field.value = profile[field.dataset.profileField] || "";
  });

  const skillsSection = sections.find(function (section) {
    return section.sectionType === "skills";
  });

  document.querySelector("#skills").value = skillsSection
    ? skillsSection.content
    : "";
    document.querySelector("#show-photo").checked = profile.showPhoto !== false;
}

// Add one blank entry card when an Add button is clicked.
function addEntry(sectionType) {
  const content = {};

  entryTypes[sectionType].fields.forEach(function (field) {
    content[field[0]] = "";
  });

  sections.push({
    id: "entry-" + Date.now() + "-" + nextId++,
    sectionType: sectionType,
    content: content,
    order: sections.reduce(function (highest, section) {
      return Math.max(highest, Number(section.order) || 0);
    }, 0) + 1
  });

  saveResume();
  renderEntryCards();
  filterEntryCards();
  renderPreview();
}

// Create an editable card for every Education, Project, Experience, or Certification.
function renderEntryCards() {
  Object.keys(entryTypes).forEach(function (sectionType) {
    const container = document.querySelector("#" + sectionType + "-entries");
    container.replaceChildren();

    getOrderedSections(sectionType).forEach(function (section, index) {
      container.append(createEntryCard(section, index));
    });
  });
}

function createEntryCard(section, index) {
  const card = document.createElement("div");
  card.className = "entry-card";
  card.dataset.id = section.id;

  const topRow = document.createElement("div");
  topRow.className = "entry-card-heading";

  const heading = document.createElement("h4");
  heading.textContent = entryTypes[section.sectionType].title + " " + (index + 1);

  const actions = document.createElement("div");
  actions.className = "entry-actions";
  actions.append(
    makeButton("Move up", "move-up", section.id),
    makeButton("Move down", "move-down", section.id),
    makeButton("Remove", "remove", section.id)
  );

  topRow.append(heading, actions);
  card.append(topRow);

  entryTypes[section.sectionType].fields.forEach(function (field) {
    const fieldName = field[0];
    const label = document.createElement("label");
    label.textContent = field[1];
    label.htmlFor = section.id + "-" + fieldName;

    let input;
    if (fieldName === "details") {
      input = document.createElement("textarea");
      input.rows = 3;
    } else {
      input = document.createElement("input");
      input.type = "text";
    }

    input.id = section.id + "-" + fieldName;
    input.value = section.content[fieldName] || "";
    input.dataset.entryField = fieldName;
    card.append(label, input);
  });

  return card;
}

function makeButton(labelText, action, id) {
  const button = document.createElement("button");
  button.type = "button";
  button.className =
    action === "remove"
      ? "button remove-entry"
      : "button button-secondary";
  button.textContent = labelText;
  button.dataset.action = action;
  button.dataset.id = id;
  return button;
}

function getOrderedSections(sectionType) {
  return sections
    .filter(function (section) {
      return section.sectionType === sectionType;
    })
    .sort(function (first, second) {
      return Number(first.order) - Number(second.order);
    });
}

// Update profile or entry data as the user types.
function handleFormInput(event) {
  const field = event.target;

  if (field.dataset.profileField) {
    profile[field.dataset.profileField] = field.value;
  } else if (field.dataset.sectionType === "skills") {
    updateSkills(field.value);
  } else if (field.dataset.entryField) {
    const card = field.closest(".entry-card");
    const section = sections.find(function (item) {
      return item.id === card.dataset.id;
    });
    section.content[field.dataset.entryField] = field.value;
  } else {
    return;
  }

  saveResume();
  renderPreview();
}
function validateResume(event) {
  event.preventDefault();

  const nameInput = document.querySelector("#name");
  const emailInput = document.querySelector("#email");
  const phoneInput = document.querySelector("#phone");
  const message = document.querySelector("#form-message");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneDigits = phoneInput.value.replace(/\D/g, "");

  if (nameInput.value.trim() === "") {
    message.textContent = "Please enter your name.";
    nameInput.focus();
    return;
  }

  if (!emailPattern.test(emailInput.value.trim())) {
    message.textContent = "Please enter a valid email address.";
    emailInput.focus();
    return;
  }

  if (
    phoneInput.value.trim() !== "" &&
    (phoneDigits.length < 7 || phoneDigits.length > 15)
  ) {
    message.textContent = "Enter a phone number with 7 to 15 digits.";
    phoneInput.focus();
    return;
  }

  message.textContent =
    "Your required details look good. Your resume is saved in this browser.";
  saveResume();
}


function handlePhotoUpload(event) {
  const file = event.target.files[0];
  const message = document.querySelector("#form-message");

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    message.textContent = "Please choose an image file.";
    event.target.value = "";
    return;
  }

  // Check image size (maximum 2 MB)
  if (file.size > 2 * 1024 * 1024) {
    message.textContent =
      "Image size exceeds 2 MB. Please upload an image smaller than 2 MB.";

    message.setAttribute("role", "alert");

    alert("Image size exceeds 2 MB. Please select a smaller image.");

    event.target.value = "";
    return;
  }

  const reader = new FileReader();

  reader.addEventListener("load", function () {
    profile.photo = reader.result;
    saveResume();
    renderPreview();
    message.textContent = "Photo added to your resume.";
  });

  reader.addEventListener("error", function () {
    message.textContent =
      "The photo could not be read. Please try another image.";
  });

  reader.readAsDataURL(file);
}


function handlePhotoToggle(event) {
  profile.showPhoto = event.target.checked;
  saveResume();
  renderPreview();
}

function clearResume() {
  const shouldClear = window.confirm("Clear the resume and its saved data?");
  if (!shouldClear) return;

  profile = {
    name: "",
    email: "",
    phone: "",
    address: "",
    linkedin: "",
    github: "",
    summary: "",
    photo: "",
    showPhoto: true
  };
  sections = [];
  resumeForm.reset();

  try {
    localStorage.removeItem(STORAGE_KEY);
    saveStatus.textContent = "Resume cleared";
  } catch (error) {
    saveStatus.textContent = "Could not clear saved data";
  }

  document.querySelector("#section-search").value = "";
  document.querySelector("#section-filter").value = "all";
  document.querySelector("#form-message").textContent = "Resume cleared.";

  fillFormFromSavedData();
  renderEntryCards();
  renderPreview();
}

// Keep Skills as one section object in the sections array.
function updateSkills(value) {
  let skills = sections.find(function (section) {
    return section.sectionType === "skills";
  });

  if (!skills && value.trim() !== "") {
    skills = {
      id: "skills-" + Date.now(),
      sectionType: "skills",
      content: value,
      order: sections.length + 1
    };
    sections.push(skills);
  } else if (skills) {
    skills.content = value;
  }
}

// Remove an entry, or change its order within its section type.
function handleEntryButtonClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "remove") {
    sections = sections.filter(function (section) {
      return section.id !== id;
    });
  } else {
    moveEntry(id, action === "move-up" ? -1 : 1);
  }

  saveResume();
  renderEntryCards();
  filterEntryCards();
  renderPreview();
}

function moveEntry(id, direction) {
  const section = sections.find(function (item) {
    return item.id === id;
  });
  if (!section) return;

  const ordered = getOrderedSections(section.sectionType);
  const index = ordered.findIndex(function (item) {
    return item.id === id;
  });
  const other = ordered[index + direction];
  if (!other) return;

  const oldOrder = section.order;
  section.order = other.order;
  other.order = oldOrder;
}

function showPreviewSection(element, title) {
  element.replaceChildren();

  const heading = document.createElement("h3");
  heading.textContent = title;
  element.append(heading);
  element.hidden = false;

  return element;
}

// Draw personal details and each resume section safely using textContent.
function renderPreview() {
  document.querySelector("#preview-name").textContent =
    profile.name.trim() || "Your Name";
    const photo = document.querySelector("#preview-photo");

if (profile.photo && profile.showPhoto !== false) {
  photo.src = profile.photo;
  photo.hidden = false;
} else {
  photo.removeAttribute("src");
  photo.hidden = true;
}

  const contact = document.querySelector("#preview-contact");
  contact.replaceChildren();
  addContactItem(contact, profile.email, "mailto:");
  addContactItem(contact, profile.phone, "tel:");
  addContactItem(contact, profile.address);
addContactItem(contact, profile.linkedin, "external");
addContactItem(contact, profile.github, "external");

  const summaryBox = document.querySelector("#preview-summary");
  summaryBox.hidden = !profile.summary.trim();

  if (!summaryBox.hidden) {
    const box = showPreviewSection(summaryBox, "Profile");
    const paragraph = document.createElement("p");
    paragraph.className = "preview-summary";
    paragraph.textContent = profile.summary;
    box.append(paragraph);
  }

  renderSkills();
  renderEntryPreview("education");
  renderEntryPreview("project");
  renderEntryPreview("experience");
  renderEntryPreview("certification");
}

function addContactItem(container, value, linkPrefix) {
  if (!value.trim()) return;

  const item = document.createElement(linkPrefix ? "a" : "span");
  item.textContent = value;

  if (linkPrefix === "external") {
    // Add https:// if the user has not entered a protocol.
    const url = /^https?:\/\//i.test(value)
      ? value.trim()
      : "https://" + value.trim();

    item.href = url;
    item.target = "_blank";
    item.rel = "noopener noreferrer";

  } else if (linkPrefix) {
    item.href = linkPrefix + value;
  }

  container.append(item);
}

function renderSkills() {
  const skillsBox = document.querySelector("#preview-skills");
  const skills = sections.find(function (section) {
    return section.sectionType === "skills";
  });

  skillsBox.hidden = !skills || !skills.content.trim();

  if (!skillsBox.hidden) {
    const box = showPreviewSection(skillsBox, "Skills");
    const paragraph = document.createElement("p");
    paragraph.className = "preview-skills";
    paragraph.textContent = skills.content;
    box.append(paragraph);
  }
}

function renderEntryPreview(sectionType) {
  const element =
    document.querySelector("#preview-" + sectionType + "s") ||
    document.querySelector("#preview-" + sectionType);

  const entries = getOrderedSections(sectionType).filter(function (section) {
    return Object.values(section.content).some(function (value) {
      return String(value).trim() !== "";
    });
  });

  element.hidden = entries.length === 0;
  if (element.hidden) return;

  const title =
    sectionType === "certification"
      ? "Certifications & Achievements"
      : entryTypes[sectionType].title;

  const box = showPreviewSection(element, title);

  entries.forEach(function (section) {
    const entry = document.createElement("div");
    entry.className = "preview-entry";

    if (section.content.title) {
      const name = document.createElement("h4");
      name.textContent = section.content.title;
      entry.append(name);
    }

   
const meta = document.createElement("p");
meta.className = "entry-meta";

if (section.content.organization) {
  meta.append(document.createTextNode(section.content.organization));
}

if (section.content.dates) {
  if (sectionType === "project") {
    const link = document.createElement("a");
    const projectUrl = section.content.dates.trim();

    link.href = /^https?:\/\//i.test(projectUrl)
      ? projectUrl
      : "https://" + projectUrl;

    link.textContent = "View Project";
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    if (section.content.organization) {
      meta.append(document.createTextNode(" · "));
    }

    meta.append(link);
  } else {
    if (section.content.organization) {
      meta.append(document.createTextNode(" · "));
    }

    meta.append(document.createTextNode(section.content.dates));
  }
}

if (meta.childNodes.length > 0) {
  entry.append(meta);
}

    if (section.content.details) {
      const details = document.createElement("p");
      details.textContent = section.content.details;
      entry.append(details);
    }

    box.append(entry);
  });
}

// The template control is created here so the required sample API stays optional.
function addSampleProfileControl() {
  const heading = document.querySelector("#builder .panel-heading");

  const button = document.createElement("button");
  button.id = "load-template";
  button.type = "button";
  button.className = "button button-secondary";
  button.textContent = "Load sample profile";

  const message = document.createElement("p");
  message.id = "template-message";
  message.className = "form-message";
  message.setAttribute("role", "status");
  message.setAttribute("aria-live", "polite");

  heading.append(button, message);
  button.addEventListener("click", loadSampleProfile);
}

// Fetch sample resume-related profile information from DummyJSON.
async function loadSampleProfile() {
  const button = document.querySelector("#load-template");
  const message = document.querySelector("#template-message");

  button.disabled = true;
  message.textContent = "Loading sample profile...";

  try {
    const response = await fetch("https://dummyjson.com/users/1");
    if (!response.ok) {
      throw new Error("The sample profile request failed.");
    }

    const user = await response.json();
    profile.name = user.firstName + " " + user.lastName;
    profile.email = user.email || "";
    profile.phone = user.phone || "";
    profile.address = user.address
      ? [user.address.city, user.address.state, user.address.country]
          .filter(Boolean)
          .join(", ")
      : "";
    sections = sections.filter(function (section) {
  return !section.id.startsWith("sample-experience-");
});

    if (user.company) {
      sections.push({
        id: "sample-experience-" + Date.now(),
        sectionType: "experience",
        content: {
          title: user.company.title || "Sample role",
          organization: user.company.name || "Sample company",
          dates: "Example profile data",
          details: user.company.department || ""
        },
        order: sections.length + 1
      });
    }

    fillFormFromSavedData();
    saveResume();
    renderEntryCards();
    filterEntryCards();
    renderPreview();

    message.textContent =
      "Sample data loaded. Replace it with your own information.";
  } catch (error) {
    message.textContent =
      "Could not load sample data. You can still build your resume manually.";
  } finally {
    button.disabled = false;
  }
}

// Create basic search and filter controls for the entry cards.
function addSearchControls() {
  const firstSection = document.querySelector(".repeatable-section");
  const tools = document.createElement("div");
  tools.className = "section-tools";

  const searchLabel = document.createElement("label");
  searchLabel.htmlFor = "section-search";
  searchLabel.textContent = "Search resume entries";

  const search = document.createElement("input");
  search.id = "section-search";
  search.type = "search";
  search.placeholder = "Search by text";

  const filterLabel = document.createElement("label");
  filterLabel.htmlFor = "section-filter";
  filterLabel.textContent = "Filter entries";

  const filter = document.createElement("select");
  filter.id = "section-filter";

  [
    ["all", "All types"],
    ["education", "Education"],
    ["project", "Projects"],
    ["experience", "Experience"],
    ["certification", "Certifications"]
  ].forEach(function (optionData) {
    const option = document.createElement("option");
    option.value = optionData[0];
    option.textContent = optionData[1];
    filter.append(option);
  });

  tools.append(searchLabel, search, filterLabel, filter);
  firstSection.before(tools);

  search.addEventListener("input", filterEntryCards);
  filter.addEventListener("change", filterEntryCards);
}

function filterEntryCards() {
  const query = document
    .querySelector("#section-search")
    .value.toLowerCase();
  const selectedType = document.querySelector("#section-filter").value;

  document.querySelectorAll(".entry-card").forEach(function (card) {
    const section = sections.find(function (item) {
      return item.id === card.dataset.id;
    });

    const matchesType =
      selectedType === "all" || section.sectionType === selectedType;
    const text = JSON.stringify(section.content).toLowerCase();

    card.hidden = !matchesType || !text.includes(query);
  });
}

// Connect the controls and draw the saved resume.
resumeForm.addEventListener("submit", validateResume);
document
  .querySelector("#photo-upload")
  .addEventListener("change", handlePhotoUpload);

document
  .querySelector("#show-photo")
  .addEventListener("change", handlePhotoToggle);

document
  .querySelector("#clear-resume")
  .addEventListener("click", clearResume);
resumeForm.addEventListener("input", handleFormInput);

resumeForm.addEventListener("click", function (event) {
  const addButton = event.target.closest("[data-add-entry]");
  const actionButton = event.target.closest("button[data-action]");

  if (addButton) {
    addEntry(addButton.dataset.addEntry);
  } else if (actionButton) {
    handleEntryButtonClick(event);
  }
});

document.querySelector("#print-resume").addEventListener("click", function () {
  window.print();
});

loadResume();
fillFormFromSavedData();
addSampleProfileControl();
addSearchControls();
renderEntryCards();
renderPreview();
