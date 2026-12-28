export interface Question {
  q: string;
  options: string[];
  correct: number;
  why: string;
}
export interface Lesson {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  minutes: number;
  body: { h: string; p: string }[];
  quiz: Question[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'what-are-deepfakes',
    title: 'What a deepfake is',
    level: 'Beginner',
    minutes: 3,
    body: [
      { h: 'A working definition', p: 'A deepfake is an image, video or recording made or altered with machine learning so that it appears to show something that did not happen. The word covers swapped faces, cloned voices and scenes generated from nothing.' },
      { h: 'Cheapfakes are more common', p: 'Much misleading media needs no AI at all. A real clip with a false caption, a slowed-down speech or a cropped photo can mislead just as well. A detector will call that media clean, because the pixels are genuine.' },
      { h: 'Not every use is harmful', p: 'The same methods are used for film dubbing, restoring a lost voice and accessibility. What matters is consent, disclosure and intent.' },
    ],
    quiz: [
      { q: 'A real photo from 2015 is shared as if it were taken today. What will an AI detector say?', options: ['It will flag it as a deepfake', 'It will probably find nothing, because the pixels are real', 'It will correct the date'], correct: 1, why: 'Detectors look at how media was made, not at whether its caption is true.' },
      { q: 'Which of these is a deepfake?', options: ['A cloned voice reading a new script', 'A photo with higher contrast', 'A video cut down to ten seconds'], correct: 0, why: 'Machine learning was used to create speech that never happened.' },
    ],
  },
  {
    id: 'face-swaps',
    title: 'How face swaps work',
    level: 'Intermediate',
    minutes: 4,
    body: [
      { h: 'Learn, map, blend', p: 'A model learns how a person’s face looks from many angles. It then draws that face with the pose, light and expression of the person in the target video, and blends the result over the original head.' },
      { h: 'Where it can go wrong', p: 'Look at the edge between face and hair, at glasses and teeth, at hands passing in front of the face, and at how light falls on the face compared with the neck. Side views and fast turns are hard for many models.' },
      { h: 'Why looking is not enough', p: 'Good swaps show none of these signs, and heavy compression creates similar marks in genuine video. Use what you see as a reason to investigate, not as an answer.' },
    ],
    quiz: [
      { q: 'You see smearing around a face in a video forwarded many times. What is the best conclusion?', options: ['It is a deepfake', 'It is genuine', 'It could be compression, so find a better copy'], correct: 2, why: 'Repeated compression smears real faces as well.' },
      { q: 'Which moment is most likely to expose a weak face swap?', options: ['A hand passing in front of the face', 'A still frontal view', 'A silent section'], correct: 0, why: 'Objects crossing the face are hard to blend correctly.' },
    ],
  },
  {
    id: 'generated-images',
    title: 'How AI-generated images are made',
    level: 'Intermediate',
    minutes: 4,
    body: [
      { h: 'From noise to picture', p: 'Most current generators are diffusion models. They start from random noise and remove it step by step, guided by a text prompt, until a picture remains.' },
      { h: 'What it leaves behind', p: 'The decoder that turns the model’s internal picture into pixels can leave a faint repeating pattern, which may appear as isolated dots in a frequency spectrum. A photo of fabric or a screen can show dots too.' },
      { h: 'Declared images', p: 'Some tools label their output with Content Credentials or embed the prompt in the file. Those labels are strong evidence when present. They are easy to strip, so their absence tells you nothing.' },
    ],
    quiz: [
      { q: 'An image has no AI label. What does that prove?', options: ['It was made by a camera', 'Nothing, because labels can be removed', 'It was edited by hand'], correct: 1, why: 'A screenshot is enough to remove most labels.' },
      { q: 'What does a diffusion model start from?', options: ['A similar photo from the web', 'Random noise', 'A 3D model'], correct: 1, why: 'It removes noise step by step until a picture remains.' },
    ],
  },
  {
    id: 'voice-cloning',
    title: 'How voice cloning works',
    level: 'Beginner',
    minutes: 3,
    body: [
      { h: 'A short sample is enough', p: 'Modern systems can copy a voice from a brief recording, then speak any text in it. Voicemail greetings and social media clips are usable sources.' },
      { h: 'The scam pattern', p: 'A familiar voice calls in distress, asks for money or a code, and insists on speed and secrecy. The pressure matters more to the scam than the quality of the voice.' },
      { h: 'What to do', p: 'Hang up and call back on a number you already have. Agree on a family code word. At work, require a second person to confirm payment changes, whoever appears to be asking.' },
    ],
    quiz: [
      { q: 'Your manager calls and asks for an urgent transfer. The voice sounds right. What should you do?', options: ['Send it, because you recognise the voice', 'Call back on a known number before acting', 'Ask the caller to talk for longer'], correct: 1, why: 'A second channel defeats the clone, however good it sounds.' },
      { q: 'What makes a voice scam effective?', options: ['Urgency and secrecy', 'Perfect audio quality', 'A long call'], correct: 0, why: 'Pressure stops people from checking.' },
    ],
  },
  {
    id: 'checking-a-claim',
    title: 'How to check something you saw online',
    level: 'Beginner',
    minutes: 4,
    body: [
      { h: 'Stop, then look sideways', p: 'Before you study the media itself, leave the page. Search for the claim, and see whether outlets with something to lose have confirmed it.' },
      { h: 'Find the first copy', p: 'A reverse image search often reveals an older original, a wider crop or a different caption. For video, search with a few still frames.' },
      { h: 'Then use forensic tools', p: 'Analyse the best copy you can find. Screenshots and forwarded files have lost much of the evidence. Treat the output as one more clue beside the source and the context.' },
    ],
    quiz: [
      { q: 'What should you do first with a shocking video?', options: ['Zoom in on the pixels', 'Look for independent reports of the event', 'Share it and ask if it is real'], correct: 1, why: 'Context resolves many cases faster than pixels do.' },
      { q: 'Which copy is best to analyse?', options: ['A screenshot', 'A copy forwarded in a chat app', 'The earliest upload or the original file'], correct: 2, why: 'Every re-save destroys evidence.' },
    ],
  },
  {
    id: 'reading-a-score',
    title: 'How to read a detector score',
    level: 'Advanced',
    minutes: 5,
    body: [
      { h: 'A score is not a probability of guilt', p: 'If a detector says 90% synthetic, the file resembles the synthetic examples it was trained on. It does not mean there is a 90% chance that this file is fake.' },
      { h: 'Base rates change everything', p: 'Suppose a detector wrongly flags 2% of real photos and catches 97% of fakes. Among 1,000 photos with 10 fakes, it flags about 10 fakes and about 20 real ones. Most of the flagged photos are genuine.' },
      { h: 'Detectors age', p: 'A model is weakest on generators released after it was trained. That is why TruthLens names each model, and treats disagreement as inconclusive instead of averaging it away.' },
    ],
    quiz: [
      { q: 'In the example above, roughly how many of the 30 flagged photos are really fake?', options: ['All 30', 'About 20', 'About 10'], correct: 2, why: 'About 10 of 10 fakes are caught, but about 20 of 990 real photos are flagged as well.' },
      { q: 'Two detectors disagree strongly. What should you do?', options: ['Average the scores', 'Trust the higher score', 'Treat it as inconclusive and find more evidence'], correct: 2, why: 'They were trained for different things, so an average hides the conflict.' },
    ],
  },
  {
    id: 'content-credentials',
    title: 'What Content Credentials prove',
    level: 'Advanced',
    minutes: 4,
    body: [
      { h: 'A signed history', p: 'C2PA Content Credentials attach a signed record to a file: what made it, what was done to it and who vouches for that. If the file changes afterwards, validation fails.' },
      { h: 'What it does not prove', p: 'A valid signature shows that the record is intact. It does not show that the scene was real, or that the signer is honest. An unknown signer can create a certificate with any name.' },
      { h: 'Four different answers', p: 'Valid from a trusted signer, intact with an unconfirmed signer, failed, and missing all mean different things. Missing is the most common, and it is not suspicious.' },
    ],
    quiz: [
      { q: 'A photo has valid credentials from a camera maker. What is proven?', options: ['The event in the photo happened as described', 'The file has not changed since it was signed', 'The photographer’s identity'], correct: 1, why: 'The signature covers the file and its record, not the meaning of the scene.' },
      { q: 'A file has no Content Credentials. This means:', options: ['It is probably fake', 'Someone removed them', 'Nothing on its own'], correct: 2, why: 'Most genuine media has never had them.' },
    ],
  },
];
