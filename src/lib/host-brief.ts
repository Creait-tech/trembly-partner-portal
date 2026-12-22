// The 38-question host retreat design brief.
// Generated from docs/workbook-data/Workbook__03_Host_Brief__102.csv (Retreat Coordinator
// Workbook, "03 Host Brief"). Edit the workbook wording here if it changes.
export interface BriefQuestion {
  id: string;
  prompt: string;
  guidance: string;
}
export interface BriefSection {
  title: string;
  questions: BriefQuestion[];
}

export const HOST_BRIEF: BriefSection[] = [
  {
    "title": "Host",
    "questions": [
      {
        "id": "Q01",
        "prompt": "What is your name, organization, and event contact?",
        "guidance": "Do not collect unnecessary sensitive details"
      },
      {
        "id": "Q02",
        "prompt": "What are you hosting?",
        "guidance": "Ticketed retreat / Private gathering, wedding, reunion or other venue rental"
      }
    ]
  },
  {
    "title": "Experience",
    "questions": [
      {
        "id": "Q03",
        "prompt": "What is the working retreat name or theme?",
        "guidance": "May be a working title"
      },
      {
        "id": "Q04",
        "prompt": "What led you to create this event?",
        "guidance": "Why does it matter to you?"
      },
      {
        "id": "Q05",
        "prompt": "What should guests experience or feel during the retreat?",
        "guidance": "Rested, connected, energized, challenged, inspired"
      },
      {
        "id": "Q06",
        "prompt": "What can participants realistically expect to take away?",
        "guidance": "Name experiences or tangible takeaways; no guarantees"
      },
      {
        "id": "Q07",
        "prompt": "What atmosphere and visual style are you imagining?",
        "guidance": "Warm/cosy, adventurous, luxurious, reflective, playful"
      },
      {
        "id": "Q18",
        "prompt": "What must be included in your program?",
        "guidance": "Sessions, group time, rest, nature, music, yoga"
      },
      {
        "id": "Q19",
        "prompt": "Any activities you definitely do not want?",
        "guidance": "Avoid misaligned activities"
      },
      {
        "id": "Q20",
        "prompt": "Which dining option would you like?",
        "guidance": "Signature Dining / Elevated Dining / Host-provided chef/caterer (subject to approval)"
      },
      {
        "id": "Q21",
        "prompt": "Which welcome gift approach do you prefer?",
        "guidance": "Trembly standard gift / Host-provided gift / Trembly curated upgrade / No gift if contract permits"
      },
      {
        "id": "Q22",
        "prompt": "If providing your own gifts, what are they and when will they arrive?",
        "guidance": "Packaging, allergies, branding, delivery location"
      },
      {
        "id": "Q23",
        "prompt": "Would you like to add branded or customized details?",
        "guidance": "Cards, robes, merchandise, special treats"
      },
      {
        "id": "Q24",
        "prompt": "Which experiences or vendors should we request?",
        "guidance": "Massage, yoga, hikes, transportation"
      },
      {
        "id": "Q25",
        "prompt": "How much free time would you like guests to have?",
        "guidance": "Less structured / balanced / very restful"
      },
      {
        "id": "Q34",
        "prompt": "Does the entire group have a dining style or menu restriction?",
        "guidance": "Vegetarian retreat / vegan / no pork / other group-wide menu"
      },
      {
        "id": "Q35",
        "prompt": "Do you want to bring your own chef, caterer, or other activity professionals?",
        "guidance": "Name, contact, insurance, service, menu, equipment and space needs"
      }
    ]
  },
  {
    "title": "Audience",
    "questions": [
      {
        "id": "Q08",
        "prompt": "Who exactly is this event for?",
        "guidance": "Use real observations; don't assume demographic characteristics"
      },
      {
        "id": "Q09",
        "prompt": "What age range, geography or life context matters to this offer, if any?",
        "guidance": "Collect only relevance-based criteria"
      },
      {
        "id": "Q10",
        "prompt": "What is happening in their life when they decide to attend?",
        "guidance": "Describe a specific moment, need, or goal"
      },
      {
        "id": "Q11",
        "prompt": "What challenges or uncertainties are they describing in their own words?",
        "guidance": "Use actual interviews or inquiry notes"
      },
      {
        "id": "Q12",
        "prompt": "What are they hoping to feel, learn or accomplish?",
        "guidance": "Guest-focused outcome"
      },
      {
        "id": "Q13",
        "prompt": "Where does your audience currently connect with you?",
        "guidance": "Email, Instagram, community, partnerships, corporate list"
      },
      {
        "id": "Q14",
        "prompt": "What evidence do you have that they'd want this experience?",
        "guidance": "Past clients, waitlist, actual conversations"
      }
    ]
  },
  {
    "title": "Offer",
    "questions": [
      {
        "id": "Q15",
        "prompt": "Expected participant count and capacity goal?",
        "guidance": "Separate attendees from facilitators and staff"
      },
      {
        "id": "Q16",
        "prompt": "What's your planned ticket or group budget range?",
        "guidance": "Can change after calculator"
      },
      {
        "id": "Q17",
        "prompt": "What type of Trembly Bald service are you booking?",
        "guidance": "The Gathering (venue rental) / The Retreat Experience (ticketed retreat) / The Signature Retreat (ticketed retreat)"
      },
      {
        "id": "Q31",
        "prompt": "What arrival and departure dates would you prefer?",
        "guidance": "Minimum 2 nights (3 calendar days); recommended Thursday–Sunday = 3 nights. Longer stays welcome when available."
      },
      {
        "id": "Q32",
        "prompt": "Do you prefer the minimum two-night stay, recommended three-night retreat, or a longer/custom stay?",
        "guidance": "2 nights / 3 nights recommended / 4 nights / 5 nights / custom ≥2"
      },
      {
        "id": "Q33",
        "prompt": "Would you like more programming days or more rest time in a longer retreat?",
        "guidance": "Longer doesn't mean more mandatory sessions"
      }
    ]
  },
  {
    "title": "Guest Care",
    "questions": [
      {
        "id": "Q26",
        "prompt": "What guest accessibility or dietary arrangements might be required?",
        "guidance": "Collect individual sensitive requests separately and securely"
      }
    ]
  },
  {
    "title": "Operations",
    "questions": [
      {
        "id": "Q27",
        "prompt": "Will arrivals and departures be individual or group transport?",
        "guidance": "Self-drive / group shuttle / mixed"
      }
    ]
  },
  {
    "title": "Marketing",
    "questions": [
      {
        "id": "Q28",
        "prompt": "What voice and words reflect your brand?",
        "guidance": "Support their voice, not generic AI language"
      },
      {
        "id": "Q29",
        "prompt": "What marketing assets already exist?",
        "guidance": "Website, email list, photos, logo"
      }
    ]
  },
  {
    "title": "Approvals",
    "questions": [
      {
        "id": "Q30",
        "prompt": "Who can approve final schedule, costs, offers and vendor requests?",
        "guidance": "Host, team, Trembly coordinator"
      }
    ]
  },
  {
    "title": "Finance",
    "questions": [
      {
        "id": "Q36",
        "prompt": "How much profit are you hoping to earn and what will you charge?",
        "guidance": "Target net profit, expected paid attendees and ticket type prices"
      },
      {
        "id": "Q37",
        "prompt": "Who will collect guest ticket payments?",
        "guidance": "Host collects independently / Trembly manages via CRM"
      }
    ]
  },
  {
    "title": "Dining",
    "questions": [
      {
        "id": "Q38",
        "prompt": "Do you want to request alternate meal service times?",
        "guidance": "Defaults preferred; typically 30-minute adjustments"
      }
    ]
  }
];

export const HOST_BRIEF_COUNT = HOST_BRIEF.reduce((n, s) => n + s.questions.length, 0);
