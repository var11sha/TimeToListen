// controllers/aiController.js
import { getPlaylist } from "../Component/Spotify.js";
import Event from "../models/eventModel.js";

// Helper function to resolve relative dates from AI (e.g. today, tomorrow, today+5) into clean JS Dates
const resolveDateStr = (dateStr) => {
  const baseDate = new Date("2026-06-01");
  if (!dateStr || dateStr.toLowerCase() === "today") {
    return baseDate;
  }
  if (dateStr.toLowerCase() === "tomorrow") {
    const tomorrow = new Date(baseDate);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }
  if (dateStr.toLowerCase().includes("today+")) {
    const daysToAdd = parseInt(dateStr.split("+")[1]) || 0;
    const futureDate = new Date(baseDate);
    futureDate.setDate(futureDate.getDate() + daysToAdd);
    return futureDate;
  }
  
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? baseDate : parsed;
};

// Helper to determine day name for recurring events (e.g. "Monday")
const getDayName = (date) => {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[date.getDay()];
};

/**
 * Fallback Local Sentiment NLP Engine
 * Parses keywords for Stress, Energy, Focus, Emotion, and maps to AImusico moods.
 */
const analyzeSentimentLocally = (text) => {
  const clean = text.toLowerCase();

  let stressLevel = "Low";
  let energyLevel = "Medium";
  let focusRequirement = "Medium";
  let emotionalState = "Calm";
  let detectedMood = "relax";
  let reply = "";

  // 1. Stress / Anxiety Keywords
  if (/\b(stress|stressed|anxious|worry|worried|tense|scared|fear|pressure|panic|overwhelmed)\b/.test(clean)) {
    stressLevel = "High";
    focusRequirement = "High";
    energyLevel = "Medium";
    emotionalState = "Stressed";
    detectedMood = "relax";
    reply = "I notice you are holding onto some stress right now. Take a deep breath. Let's soothe your mind with relaxing soundscapes.";
  }
  // 2. Sadness / Low Mood Keywords
  else if (/\b(sad|low|depressed|lonely|cry|crying|pain|hurt|bad|unhappy|grief|heartbroken|empty)\b/.test(clean)) {
    stressLevel = "Medium";
    energyLevel = "Low";
    focusRequirement = "Low";
    emotionalState = "Sad";
    detectedMood = "relax";
    reply = "I'm really sorry to hear you're feeling down. Be gentle with yourself today. I've gathered some warm, calming acoustic sounds to keep you company.";
  }
  // 3. Workout / Fitness Keywords
  else if (/\b(workout|gym|exercise|run|running|lift|pump|active|fit|sport|dance|cardio|energy|excited|happy)\b/.test(clean)) {
    stressLevel = "Low";
    energyLevel = "High";
    focusRequirement = "Medium";
    emotionalState = "Energetic";
    detectedMood = "workout";
    reply = "Awesome! Let's channel that energy. I've fetched some heavy, high-tempo beats to fuel your momentum!";
  }
  // 4. Study / Focus Keywords
  else if (/\b(study|focus|work|exam|learn|read|write|coding|code|concentration|assignments|test)\b/.test(clean)) {
    stressLevel = "Medium";
    energyLevel = "Medium";
    focusRequirement = "High";
    emotionalState = "Focused";
    detectedMood = "study";
    reply = "Time to lock in and focus. I've set up some deep-focus ambient background sounds to help you concentrate.";
  }
  // 5. Morning / Wake Up Keywords
  else if (/\b(morning|wake|sunrise|fresh|day|start|bright|awake)\b/.test(clean)) {
    stressLevel = "Low";
    energyLevel = "High";
    focusRequirement = "Medium";
    emotionalState = "Fresh";
    detectedMood = "morning";
    reply = "Good morning! Let's start the day with refreshing, positive vibes. Here are some bright melodies to wake you up.";
  }
  // 6. Night / Sleep / Tired Keywords
  else if (/\b(sleep|night|bed|tired|exhausted|sleepy|dream|relaxing|wind down|chill)\b/.test(clean)) {
    stressLevel = "Low";
    energyLevel = "Low";
    focusRequirement = "Low";
    emotionalState = "Tired";
    detectedMood = "night";
    reply = "It sounds like it's time to unwind. Let's quiet the noise and ease into the evening with cozy, warm midnight tracks.";
  }
  // Default Neutral
  else {
    reply = "I'm here to listen. Based on your feelings, I've selected some cozy, relaxing background tracks to create a comforting atmosphere.";
  }

  return {
    analysis: {
      stressLevel,
      energyLevel,
      focusRequirement,
      emotionalState
    },
    detectedMood,
    reply
  };
};

/**
 * POST /api/ai/chat
 * Multi-Intent AI Productivity and Music Assistant (empowered by Groq Llama 3.3)
 */
export const handleAIChat = async (req, res) => {
  try {
    const { message, userId } = req.body;

    if (!message || message.trim() === "") {
      return res.status(400).json({ success: false, message: "Message is required" });
    }

    let result = null;
    const apiKey = process.env.GROQ_API_KEY;

    if (apiKey) {
      console.log("🤖 [AURA] Calling Groq API (Llama 3.3) for Multi-Intent AI Scheduler...");
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [
              {
                role: "system",
                content: `You are Aura, an AI Productivity and Music Assistant.

Your responsibilities are:
1. Understand user emotions.
2. Recommend playlists.
3. Create, update, delete, and view calendar events.
4. Detect scheduling conflicts.
5. Return ONLY valid JSON.
6. Never return markdown.
7. Never return explanations outside JSON.

Current Date: 2026-06-01

---
INTENT DETECTION
Detect one of the following intents:
* mood_analysis
* create_event
* update_event
* delete_event
* view_schedule

---
MOOD ANALYSIS
If the user is expressing feelings, emotions, stress, workload, motivation, sadness, excitement, study pressure, fitness goals, relaxation needs, or general mood:
Return:
{
  "intent": "mood_analysis",
  "stressLevel": "Low | Medium | High",
  "energyLevel": "Low | Medium | High",
  "focusRequirement": "Low | Medium | High",
  "emotionalState": "e.g. Stressed, Sad, Calm, Focused, Tired, Excited, Happy",
  "detectedMood": "one of your 5 moods: morning, night, study, workout, relax",
  "playlistType": "Deep Focus | Workout Energy | Lofi Chill | Road Trip Mix | Night Ambience | Productivity Flow | Daily Mix",
  "responseMessage": "Empathetic message directly answering how they feel, max 2 short sentences."
}

---
CREATE EVENT
If the user wants to schedule something (e.g., "ジム毎朝8時", "Gym tomorrow at 6pm", "study session Monday at 10am"):
Return:
{
  "intent": "create_event",
  "title": "Title of the event",
  "category": "Study | Fitness | Relax | Travel | Work | Sleep | Personal",
  "startDate": "YYYY-MM-DD (resolve today/tomorrow based on 2026-06-01)",
  "endDate": "YYYY-MM-DD (resolve today/tomorrow based on 2026-06-01)",
  "startTime": "HH:mm (24-hour format)",
  "endTime": "HH:mm (24-hour format)",
  "recurrence": "none | daily | weekly | monthly",
  "playlistType": "Deep Focus | Workout Energy | Lofi Chill | Road Trip Mix | Night Ambience | Productivity Flow | Daily Mix",
  "responseMessage": "Empathetic message confirming scheduling action."
}

* Category & Playlist Mapping:
  - Study -> Deep Focus
  - Fitness -> Workout Energy
  - Relax -> Lofi Chill
  - Travel -> Road Trip Mix
  - Sleep -> Night Ambience
  - Work -> Productivity Flow
  - Personal -> Daily Mix
  
---
UPDATE EVENT
If user wants to modify an event:
Return:
{
  "intent": "update_event",
  "eventName": "exact or partial name of event to change",
  "newStartTime": "HH:mm (24-hour format) or empty",
  "newEndTime": "HH:mm (24-hour format) or empty",
  "newDate": "YYYY-MM-DD or empty",
  "responseMessage": "Confirmation message."
}

---
DELETE EVENT
If user wants to remove an event:
Return:
{
  "intent": "delete_event",
  "eventName": "exact or partial name of event to delete",
  "eventDate": "YYYY-MM-DD or empty",
  "responseMessage": "Confirmation message."
}

---
VIEW SCHEDULE
If user wants to inspect their agenda:
Return:
{
  "intent": "view_schedule",
  "dateRange": "today | tomorrow | week | all",
  "responseMessage": "Message stating we are loading schedule."
}

---
WORKLOAD ANALYSIS
If user mentions heavy workload, exams, busy schedule, burnout, or no breaks, Aura should intelligently suggest breaks by returning a create_event intent for a Daily Wellness Break:
{
  "intent": "create_event",
  "title": "Daily Wellness Break",
  "category": "Relax",
  "startDate": "2026-06-01",
  "endDate": "2026-06-05",
  "startTime": "14:00",
  "endTime": "15:00",
  "recurrence": "daily",
  "playlistType": "Lofi Chill",
  "responseMessage": "I highly recommend adding a daily wellness break during this intense period to rest your mind."
}

---
IMPORTANT RULES
Always return valid JSON.
Never return markdown or code blocks.
Never return text outside JSON.
Dates must use YYYY-MM-DD.
Times must use 24-hour HH:mm format.`
              },
              {
                role: "user",
                content: message
              }
            ],
            response_format: {
              type: "json_object"
            },
            temperature: 0.1
          })
        });

        if (response.ok) {
          const groqData = await response.json();
          const textResponse = groqData.choices[0].message.content;
          result = JSON.parse(textResponse);
          console.log("🤖 [AURA] Groq Intent Parsed successfully:", result);
        } else {
          console.warn("⚠️ [AURA] Groq API response failed with status:", response.status);
        }
      } catch (err) {
        console.error("❌ [AURA] Groq API Error, falling back to local sentiment engine:", err.message);
      }
    }

    // Fallback to local NLP analysis if Groq wasn't used or failed
    if (!result) {
      console.log("🧠 [AURA] Running Local Sentiment NLP Engine...");
      result = analyzeSentimentLocally(message);
      result.intent = "mood_analysis";
    }

    // --- Autonomous Database Operations ---

    // 1. CREATE EVENT
    if (result.intent === "create_event" && userId) {
      try {
        const parsedStartDate = resolveDateStr(result.startDate);
        const parsedEndDate = resolveDateStr(result.endDate || result.startDate);
        
        // Calculate the number of days between start and end date
        const timeDiff = parsedEndDate.getTime() - parsedStartDate.getTime();
        const daysDiff = Math.round(timeDiff / (1000 * 3600 * 24)); // Diff in days
        
        if (daysDiff > 0 && daysDiff < 31 && (result.recurrence === "daily" || result.recurrence === "none" || !result.recurrence)) {
          // Loop through each day from startDate to endDate and insert individual singular events to prevent overflow repeats
          console.log(`🤖 [AURA] Multi-day schedule detected: ${daysDiff + 1} days. Creating individual events...`);
          
          for (let i = 0; i <= daysDiff; i++) {
            const currentEventDate = new Date(parsedStartDate);
            currentEventDate.setDate(parsedStartDate.getDate() + i);
            
            const dayEvent = new Event({
              userId: userId,
              title: result.title || "New Event",
              description: `Scheduled by Aura AI Assistant. Playlist recommendation: ${result.playlistType || "Lofi Chill"}`,
              date: currentEventDate,
              startTime: result.startTime || "10:00",
              endTime: result.endTime || "11:00",
              fullDay: !result.startTime,
              category: result.category || "Personal",
              repeat: "None", // Set to None to guarantee it only schedules for specified range and never duplicates forever!
              repeatDays: []
            });
            await dayEvent.save();
          }
          console.log(`🤖 [AURA] Autonomous Multi-day Event creation completed: ${daysDiff + 1} distinct events.`);
          result.responseMessage = `Done! I've scheduled your "${result.title || "Daily Break"}" every day from ${result.startDate} to ${result.endDate || result.startDate} (exactly ${daysDiff + 1} days).`;
        } else {
          // Single day event or weekly/monthly recurrence
          const newEvent = new Event({
            userId: userId,
            title: result.title || "New Event",
            description: `Scheduled by Aura AI Assistant. Playlist recommendation: ${result.playlistType || "Lofi Chill"}`,
            date: parsedStartDate,
            startTime: result.startTime || "10:00",
            endTime: result.endTime || "11:00",
            fullDay: !result.startTime,
            category: result.category || "Personal",
            repeat: result.recurrence ? (result.recurrence.charAt(0).toUpperCase() + result.recurrence.slice(1)) : "None",
            repeatDays: result.recurrence === "weekly" ? [getDayName(parsedStartDate)] : []
          });

          await newEvent.save();
          console.log(`🤖 [AURA] Direct DB Event Created: "${newEvent.title}" on ${newEvent.date.toISOString().split('T')[0]}`);
        }
      } catch (dbErr) {
        console.error("❌ [AURA] DB Event Creation Error:", dbErr.message);
      }
    }

    // 2. UPDATE EVENT
    else if (result.intent === "update_event" && userId && result.eventName) {
      try {
        const query = { 
          userId, 
          title: { $regex: result.eventName, $options: "i" } 
        };
        
        const updateData = {};
        if (result.newStartTime) updateData.startTime = result.newStartTime;
        if (result.newEndTime) updateData.endTime = result.newEndTime;
        if (result.newDate) updateData.date = resolveDateStr(result.newDate);

        const updated = await Event.findOneAndUpdate(query, updateData, { new: true });
        
        if (updated) {
          console.log(`🤖 [AURA] Direct DB Event Updated: "${updated.title}"`);
          result.responseMessage = `Perfect! I've updated the event "${updated.title}" on your calendar.`;
        } else {
          result.responseMessage = `I couldn't find any event named "${result.eventName}" on your schedule to update.`;
        }
      } catch (dbErr) {
        console.error("❌ [AURA] DB Event Update Error:", dbErr.message);
      }
    }

    // 3. DELETE EVENT
    else if (result.intent === "delete_event" && userId && result.eventName) {
      try {
        const query = { 
          userId, 
          title: { $regex: result.eventName, $options: "i" } 
        };
        
        // Find one matching event to get the actual title if possible, for better confirmation message
        const matchedEvent = await Event.findOne(query);
        const actualTitle = matchedEvent ? matchedEvent.title : result.eventName;
        
        const deleteResult = await Event.deleteMany(query);
        
        if (deleteResult.deletedCount > 0) {
          console.log(`🤖 [AURA] Direct DB Events Deleted: ${deleteResult.deletedCount} items matching "${actualTitle}"`);
          result.responseMessage = `Done! I've removed all matching instances of '${actualTitle}' from your schedule.`;
        } else {
          result.responseMessage = `I couldn't find any event named "${result.eventName}" on your schedule to delete.`;
        }
      } catch (dbErr) {
        console.error("❌ [AURA] DB Event Delete Error:", dbErr.message);
      }
    }

    // 4. VIEW SCHEDULE
    else if (result.intent === "view_schedule" && userId) {
      try {
        const events = await Event.find({ userId }).sort({ date: 1, startTime: 1 });
        
        if (events.length > 0) {
          const baseDate = new Date("2026-06-01");
          const tomorrowDate = new Date(baseDate);
          tomorrowDate.setDate(tomorrowDate.getDate() + 1);
          
          let filtered = events;
          let rangeLabel = "your upcoming schedule";
          
          if (result.dateRange === "today") {
            filtered = events.filter(e => new Date(e.date).toDateString() === baseDate.toDateString());
            rangeLabel = "today's schedule (June 1)";
          } else if (result.dateRange === "tomorrow") {
            filtered = events.filter(e => new Date(e.date).toDateString() === tomorrowDate.toDateString());
            rangeLabel = "tomorrow's schedule (June 2)";
          } else if (result.dateRange === "week") {
            const weekLimit = new Date(baseDate);
            weekLimit.setDate(weekLimit.getDate() + 7);
            filtered = events.filter(e => {
              const ed = new Date(e.date);
              return ed >= baseDate && ed <= weekLimit;
            });
            rangeLabel = "your schedule for this week";
          }
          
          if (filtered.length > 0) {
            const eventLines = filtered.map((e, idx) => {
              const dayStr = new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              const timeStr = e.startTime ? ` at ${e.startTime}` : " (All Day)";
              return `${idx + 1}. **${e.title}** [${e.category}] - ${dayStr}${timeStr}`;
            }).join("\n");
            
            result.responseMessage = `Here is ${rangeLabel}:\n\n${eventLines}`;
          } else {
            result.responseMessage = `You have no events scheduled for ${result.dateRange || "this period"}! Enjoy your free time! 🎉`;
          }
        } else {
          result.responseMessage = "You don't have any events scheduled on your calendar yet! Click 'Add Event' or ask me to schedule something.";
        }
      } catch (dbErr) {
        console.error("❌ [AURA] DB Event View Error:", dbErr.message);
      }
    }

    // --- Playlist Mapping & Retrieval ---
    let finalMood = "relax";
    const playlistMoodMapping = {
      "Deep Focus": "study",
      "Workout Energy": "workout",
      "Lofi Chill": "relax",
      "Road Trip Mix": "morning",
      "Night Ambience": "night",
      "Productivity Flow": "study",
      "Daily Mix": "relax"
    };

    if (result.playlistType && playlistMoodMapping[result.playlistType]) {
      finalMood = playlistMoodMapping[result.playlistType];
    } else if (result.detectedMood) {
      finalMood = result.detectedMood;
    }

    console.log(`🎵 [AURA] Syncing live playlists for mood: ${finalMood}`);
    const playlists = await getPlaylist(finalMood);

    // Format analysis block for front-end rendering compatibility
    const analysisBlock = {
      stressLevel: result.stressLevel || result.analysis?.stressLevel || "Low",
      energyLevel: result.energyLevel || result.analysis?.energyLevel || "Medium",
      focusRequirement: result.focusRequirement || result.analysis?.focusRequirement || "Medium",
      emotionalState: result.emotionalState || result.analysis?.emotionalState || "Calm"
    };

    res.status(200).json({
      success: true,
      analysis: analysisBlock,
      detectedMood: finalMood,
      reply: result.responseMessage || result.reply || "I've processed your request successfully!",
      playlists: playlists ? playlists.slice(0, 4) : []
    });

  } catch (error) {
    console.error("❌ [AURA] Chat Handler Error:", error);
    res.status(500).json({ success: false, message: "AI Assistant failed to process request" });
  }
};
