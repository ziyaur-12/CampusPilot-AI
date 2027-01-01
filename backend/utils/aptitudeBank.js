// Original CampusPilot exercises. The first choice is the key before shuffling.
const categories = ["Quantitative", "Reasoning", "Verbal", "Technical"];
function question(topic, prompt, correct, distractors, explanation) {
  return { topic, prompt, choices: [correct, ...distractors].map(String), explanation };
}
function quantitative(n) {
  const q = question;
  const cost = 1000 + 200*n;
  const distance = 120 + 12*n;
  const days = 5+n;
  const count = 10+n;
  const total = 100+50*n;
  const units = 20+n;
  return [
    q("Successive percentages", "Applications rose by 20% from " + total + " and then fell by 10%. How many remain?",
      total*108/100, [total*110/100,total,total*120/100], "Apply each change to the new base: " + total + " x 1.20 x 0.90 = " + total*108/100 + "."),
    q("Profit and discount", "A laptop accessory costing Rs " + cost + " is marked 40% above cost and sold at a 25% discount. Find the profit in rupees.",
      cost/20,[cost*15/100,cost/10,cost/4],"Selling price is 1.4 x 0.75 = 1.05 times cost. The gain is 5% of " + cost + "."),
    q("Work rates","A completes a migration in " + 2*days + " days, B in " + 3*days + " days. At constant independent rates, how many days together?",
      6*days/5,[days,5*days/2,days*2],"Add rates, not times: 1/" + 2*days + " + 1/" + 3*days + " = 5/" + 6*days + " jobs per day. Invert to get days."),
    q("Average speed","A driver covers " + distance + " km at 40 km/h and the same distance back at 60 km/h. Find the average speed in km/h.",
      48,[50,45,52],"Divide total distance by total time. Equal distances give 2 x 40 x 60 / (40 + 60) = 48."),
    q("Ratios","A and B share a bonus in the ratio 3:5. B receives Rs " + 200*days + " more than A. What is the total bonus?",
      800*days,[500*days,600*days,1000*days],"The gap of two parts equals Rs " + 200*days + ". The total has eight parts, four times the gap."),
    q("Mixtures","A tank contains " + 5*days + " L of a 40% sugar solution. How many litres of water make it 25% sugar?",
      3*days,[2*days,days,4*days],"Sugar stays at " + 2*days + " L. At 25% the final volume is " + 8*days + " L. Subtract the starting volume."),
    q("Weighted average","The average score of " + count + " trainees was 72. A score of 68 was entered instead of " + (68+count) + ". Find the corrected average.",
      73,[71,74,72],"The total increases by " + count + ". Dividing by " + count + " trainees adds one to the average."),
    q("Compound interest","Rs " + cost + " earns 10% compounded annually. How much more interest does it earn than simple interest at the same rate over two years?",
      cost/100,[cost/10,cost/50,cost/5],"Only the second year earns interest on the first year's interest. Extra = principal x 0.1 x 0.1."),
    q("Combinations","From " + count + " engineers, select two for a review panel. Order does not matter. How many panels are possible?",
      count*(count-1)/2,[count*(count-1),count*count,count*(count+1)/2],"There are " + count + " choices then " + (count-1) + ". Divide by 2 because swapping the pair gives the same panel."),
    q("Probability","A box contains 4 blue and 3 green cards. Two are drawn without replacement. What is the probability of different colours?",
      "4/7",["2/7","3/7","12/49"],"Count both orders: (4/7)(3/6) + (3/7)(4/6) = 24/42 = 4/7."),
    q("Data interpretation","Campus A: 120 tested, 48 cleared. Campus B: 80 tested, 44 cleared. What percentage of all tested students cleared?",
      "46%",["47.5%","50%","44%"],"Add the counts first: (48 + 44) / (120 + 80) = 92/200. Averaging the two rates ignores sample size."),
    q("Relative speed","A train " + distance + " m long passes a platform " + distance*2 + " m long in " + distance/4 + " seconds. Find its speed in km/h.",
      43.2,[14.4,28.8,36],"The train travels three times its length. That gives 12 m/s. Multiply by 3.6 for km/h."),
    q("Pipes","A pipe fills a tank in " + days + " hours. A leak empties it in " + days*3 + " hours. Starting empty, how long to fill with both open, in hours?",
      days*1.5,[days*0.75,days*2,days*3],"Net rate is 1/" + days + " minus 1/" + days*3 + ", or 2/" + days*3 + ". Take the reciprocal."),
    q("Number systems","What is the smallest integer greater than 100 that leaves remainder 3 when divided by both 8 and 12?",
      123,[103,111,115],"Subtract 3. The result must be a multiple of LCM(8,12) = 24. The first suitable multiple is 120."),
    q("Ages","Today a manager is twice as old as a trainee. After " + days + " years their ages will be in the ratio 5:3. How old is the trainee now?",
      2*days,[days,3*days,4*days],"Let the trainee be x. Then 3(2x + " + days + ") = 5(x + " + days + "), so x = " + 2*days + "."),
    q("Scheduling","Two services run every 18 and 24 minutes. They both run at 09:00. How many times after 09:00 and up to 13:00 do they run together?",
      3,[2,4,5],"LCM(18,24) is 72. Within 240 minutes the common times are at 72, 144 and 216 minutes."),
    q("Break-even","A workshop has fixed costs of Rs " + units*80 + ". Each ticket sells for Rs 150 and costs Rs 70 to service. How many tickets exactly cover the costs?",
      units,[units+2,units*2,units-2],"Each ticket contributes Rs 80 toward fixed costs. Divide " + units*80 + " by 80."),
    q("Data sufficiency","Is integer x a multiple of 12? I. x is divisible by 4. II. x is divisible by 6.",
      "Both together only",["I alone","II alone","Even both are insufficient"],"4 alone and 6 alone are counterexamples. A common multiple of both is divisible by their LCM, 12."),
    q("Inclusion and exclusion","Of " + total + " students, 60% know Python and 50% know SQL. If 20% know neither, how many know both?",
      total*3/10,[total/10,total/5,total*4/10],"80% know at least one. Subtract 80% from 60% + 50% to get the overlap of 30%."),
    q("Permutations","How many distinct arrangements of the letters in LEVEL are possible if the two Ls must be adjacent?",
      12,[24,30,60],"Treat LL as a single block. Four objects remain with E repeated twice: 4! / 2! = 12."),
  ];
}

// topic | prompt | correct | three distractors | reasoning
const reasoning = [
  ["Number series","Continue the pattern of successive even increments: 7, 11, 17, 25, 35, ?","47","45","46","49","The gaps are 4, 6, 8, 10, then 12."],
  ["Sequencing","Five tasks P,Q,R,S,T run once each. P precedes Q, R immediately follows Q, S is first and T is last. Which is third?","Q","P","R","S","The only arrangement is S P Q R T."],
  ["Syllogism","All analysts use SQL. Some interns are analysts. Which must follow?","Some interns use SQL","All SQL users are analysts","All interns use SQL","No interns use SQL","The interns who are analysts must use SQL. The rest are unknown."],
  ["Direction sense","Walk 8 m north, turn right for 6 m, turn right for 16 m. What is the shortest distance to the start?","10 m","14 m","18 m","30 m","The final displacement is 6 east and 8 south. The straight distance is the square root of 36 + 64."],
  ["Coding patterns","A device shifts letters alternately +2, -1 starting at the first letter. How is DATA encoded? Wrap after Z.","FZVZ","ECUB","FBVB","CZUZ","D becomes F, A wraps to Z, T becomes V and A wraps to Z."],
  ["Ordering","Rina is 14th from the top and 23rd from the bottom, without ties. How many candidates are there?","36","37","35","38","Add ranks and subtract one because Rina was counted twice."],
  ["Constraints","Choose exactly two modules. A requires B. B cannot run with C. D requires C. Which pair is valid?","C and D","A and C","B and D","B and C","D can run with C. A needs B and B cannot coexist with C or with D requiring C."],
  ["Conditional logic","If a build fails, a ticket is created. No ticket was created. Assuming the rule always runs, what follows?","The build did not fail","The build failed","The ticket was deleted","Nothing follows","A failure would imply a ticket, contradicting the observation."],
  ["State tracking","A cursor starts at 2. Operations run in order: double, add 3, swap the digits if there are two, square, then swap digits. Final value?","94","49","74","16","2 becomes 4, then 7. No swap yet. Squaring gives 49 and the final swap gives 94."],
  ["Calendar","A non-leap year begins on Friday. On which day does the next year begin?","Saturday","Thursday","Sunday","Friday","365 is 52 weeks plus one day."],
  ["Family relations","Mira is Dev's only sister. Dev is the father of Raj. How is Mira related to Raj?","Paternal aunt","Maternal aunt","Sister","Grandmother","Mira is the sister of Raj's father."],
  ["Truth statements","Exactly one server failed. A says B failed. B says C failed. C says B did not fail. If exactly two statements are true, which server failed?","C","A","B","Impossible","A and C contradict each other, so one is true. B must also be true."],
  ["Grid moves","A robot may move only right or down. To reach a target it needs two right moves and three down moves. How many routes exist?","10","6","12","20","Choose the two positions of right moves among five moves: 5 x 4 / 2."],
  ["Letter series","Step sizes increase by one letter each time: B, E, I, N, T, ? Wrap after Z.","A","Z","B","C","Steps are 3, 4, 5, 6 and 7. T plus seven wraps to A."],
  ["Seating","Four people sit facing north. J is immediately left of K. M sits at the right end. L is not at an end. Who is second from the left?","K","J","L","M","With M last, the pair JK must start at the first seat or L would be first. Order: J K L M."],
  ["Decision rules","A file is archived if it is older than 30 days AND either tagged or signed. Which file qualifies?","31 days, signed only","30 days, tagged and signed","40 days, neither","12 days, tagged","Only the signed 31-day file passes both the strict age threshold and the inclusive OR condition."],
  ["Data sufficiency","Is P faster than Q? I. P is faster than R. II. Q is slower than R.","Both together only","I alone","II alone","Neither together nor alone","Together the order is P, R, Q from fastest to slowest."],
  ["Alternating patterns","Two sequences alternate: 2, 20, 6, 17, 18, 14, 54, ? Continue the same operations.","11","12","9","162","Odd positions triple. Even positions decrease by 3, so 14 becomes 11."],
  ["Grouping","Six trainees form teams of three. A and B must stay together. C cannot join A. D joins C. E cannot join D. Who joins A and B?","E","F","C","D","C and D are on the other team. E cannot join them, so E completes the team with A and B."],
  ["Critical reasoning","After training, the pass rate rose. Which fact most weakens the claim that training alone caused the rise?","The second test was easier","Attendance was recorded","Both tests used pencils","The venue was unchanged","A different test difficulty offers an alternative explanation for the change."],
];
const verbal = [
  ["Subject agreement","Choose the correct verb: Each of the reports ___ a summary.","contains","contain","have contained","are containing","Each is singular even when the phrase after it contains a plural noun."],
  ["Reading comprehension","A pilot reduced median response time but increased the slowest 5% of response times. What can be concluded?","Typical responses improved while the slow tail worsened","Every request improved","All responses became slower","The average necessarily fell","The median and the slowest group moved in opposite directions. No mean is reported."],
  ["Vocabulary","In 'The patch mitigated the outage', what does mitigated mean?","Reduced the impact of","Predicted","Caused","Fully prevented","Mitigation reduces harm without necessarily eliminating it."],
  ["Sentence order","Arrange the steps. P: Publish the fix. Q: Reproduce the bug. R: Confirm the fix with a test. S: Implement the fix. Tests must pass before release.","Q S R P","Q R P S","P Q S R","S P Q R","Reproduce, implement, test, then release."],
  ["Conditionals","Complete the sentence: If the team had tested the backup, it ___ the issue earlier.","would have found","will find","would finds","had find","A hypothetical past result uses would have plus the past participle."],
  ["Workplace writing","Which update gives the clearest next action and deadline?","Please approve the attached budget by 4 pm IST today.","Please do the needful.","Approval might be useful.","Review this sometime.","The budget, required action and deadline are all explicit."],
  ["Prepositions","The engineer is responsible ___ maintaining the server.","for","of","to","at","Responsible for introduces a task or duty."],
  ["Parallelism","Pick the parallel list: The role involves planning, testing and ___.","deploying releases","to deploy releases","deployment of releases","releases are deployed","All three items should use the same grammatical form."],
  ["Inference","Only applicants who submit a portfolio are shortlisted. Nita submitted a portfolio. What follows?","Her shortlist status is unknown","She was shortlisted","She was rejected","No one was shortlisted","Submission is necessary but may not be sufficient."],
  ["Connectors","The release passed all automated tests. ___, users reported an accessibility issue.","Nevertheless","Therefore","For example","Similarly","The unexpected issue contrasts with the successful tests."],
  ["Conciseness","Which sentence preserves the meaning of 'Due to the fact that it rained, the match was delayed' most concisely?","Rain delayed the match.","Rain cancelled the match.","The match caused rain.","The match ended before rain.","Delay, cause and event are all preserved."],
  ["Tenses","By the time the client arrived yesterday, we ___ the demo.","had prepared","will prepare","have prepare","preparing","The earlier of two past events can use the past perfect."],
  ["Active voice","Convert to active voice: The defect was reported by Leena.","Leena reported the defect.","Leena reports the defect.","The defect reported Leena.","Leena had been reported.","Keep the past tense and make the original agent the subject."],
  ["Modifiers","Which sentence clearly says that Maya reviewed the report?","After reviewing the report, Maya revised the chart.","After reviewing the report, the chart changed.","The report reviewed Maya.","Reviewing the report, the chart was revised.","The introductory action must attach to the person performing it."],
  ["Vocabulary","A manager requests a concise summary. Which response fits best?","A short account of the main points","A raw event log","A detailed transcript","An unrelated example","Concise means brief while retaining the important information."],
  ["Reading comprehension","Only the support team adopted a new tool in June. All teams adopted it in July. Which is supported?","Support adopted it before the other teams","No team used it in June","All teams used it in June","Support stopped in July","The first sentence identifies support as the early adopter."],
  ["Error spotting","Which word needs correction? Neither candidate have submitted the form.","have","Neither","candidate","submitted","Neither candidate is singular. Replace have with has."],
  ["Punctuation","Choose the correct possessive for a lounge shared by several employees.","Employees' lounge","Employee's lounge","Employees lounge's","Employees's lounge","For a regular plural ending in s, place the apostrophe after s."],
  ["Reported speech","Reporting a week later, change 'I will send it tomorrow,' Riya said.","Riya said she would send it the next day.","Riya said I will send it yesterday.","Riya says she sent it last month.","Riya said she had sent it already.","Will shifts to would, and tomorrow becomes the next day."],
  ["Critical reading","A survey of volunteers found that 90% prefer remote work. What should be checked before applying this result to all employees?","Whether volunteers represent the workforce","The survey title font","The office address format","The length of the company name","Voluntary participation can create selection bias."],
];

const technical = [
  ["Binary search","In a sorted array of 127 distinct values, how many midpoint probes can a standard binary search need in the worst case?","7","6","8","127","The successive maximum search sizes are 127, 63, 31, 15, 7, 3, 1."],
  ["Complexity","For i = 1, 2, 4, ... up to n, a loop performs exactly i writes. What is the tight asymptotic total?","Theta(n)","Theta(log n)","Theta(n log n)","Theta(n squared)","The geometric sum through the largest power of two at most n is less than 2n and at least n."],
  ["Hash tables","You need one pass to check whether two different array positions sum to k. What gives expected linear time?","Check k-x in a set of previously seen values, then insert x","Compare every pair","Sort with selection sort","Keep only the maximum","A hash lookup takes expected constant time. Check before inserting to avoid reusing an index."],
  ["Graphs","Roads all take one minute. Which traversal finds minimum travel time from one source in O(V+E) with adjacency lists?","Breadth-first search","Depth-first search without revisits","In-order traversal","Heap sort","BFS reaches vertices in order of increasing number of edges."],
  ["Stacks","Push 4, push 8, pop, push 2, push 5, pop twice. What remains on top?","4","8","2","5","Pops remove 8, then 5, then 2. Only 4 remains."],
  ["SQL","A table has five rows. Two rows have NULL as salary. What does SELECT COUNT(salary) return?","3","5","2","0","COUNT(column) excludes NULL. COUNT(*) would return five."],
  ["Testing","A function accepts integer ages from 18 through 60 inclusive. Which set tests both limits and the nearest invalid values?","17, 18, 60, 61","18, 25, 40, 60","10, 20, 30, 40","17, 19, 59, 61","Check each endpoint and the adjacent rejected value."],
  ["Operating systems","A process waits for a disk read to finish. What is its usual state during the wait?","Blocked","Running","Terminated","Ready to execute","The process cannot proceed until the I/O event completes."],
  ["Trees","A full binary tree has 15 internal nodes. Each has two children. How many leaves are there?","16","15","30","31","There are 30 edges and therefore 31 nodes. Subtract 15 internal nodes."],
  ["Queues","Which structure supports first-in first-out processing of pending requests?","Queue","Stack","Unordered set","Max heap by priority","A queue removes the earliest inserted item first."],
  ["Pseudocode","x starts at 1. For i from 1 to 4 inclusive, set x = 2*x + i. What is x?","42","26","36","46","Trace the values: 3, 8, 19, 42."],
  ["Sorting","Which property ensures that equal sort keys retain their original relative order?","Stability","In-place storage","Recursion","Random pivot selection","A stable sort preserves the original order of ties."],
  ["Database design","What ensures every non-null order.customer_id references an existing customer?","Foreign key constraint","A comment on the column","An index without a constraint","A default value","A foreign key enforces referential integrity."],
  ["Dynamic programming","A staircase has five steps. You may climb one or two at a time. How many ordered ways reach the top?","8","5","10","16","Each state sums the previous two. Starting at 1 way for zero steps gives 1, 1, 2, 3, 5, 8."],
  ["Linked lists","Given a pointer to the node immediately before the target in a singly linked list, what time does unlinking that target take?","Theta(1)","Theta(n)","Theta(log n)","Theta(n squared)","The predecessor is already available. Only its next pointer needs adjustment."],
  ["HTTP","Which HTTP status normally represents a successfully created resource?","201","204","301","404","201 means Created. 204 represents success without a response body."],
  ["Arrays","A sorted array contains duplicates. Which operation finds the first position whose value is at least x in logarithmic time?","Lower bound","Linear scan","Reverse the array","Find the maximum","Lower bound halves the remaining interval while preserving the first possible match."],
  ["Concurrency","Two threads each read the same initial counter 5, add one and both store 6. What happened?","Lost update","Deadlock","Stack overflow","Cache eviction","Both used the same stale value, so one increment was lost."],
  ["SQL joins","A left table has two rows. One matches three right rows and one has no match. How many rows does a LEFT JOIN return?","4","3","2","6","Each match contributes a row and the unmatched left record contributes one NULL-extended row."],
  ["Graphs","A project dependency graph contains a directed cycle. Which operation is impossible on the whole graph?","Topological ordering","Counting vertices","Breadth-first traversal","Building adjacency lists","Every task in the cycle depends indirectly on itself, preventing a valid prerequisite ordering."],
];

// Each company drill includes these topics, then samples the rest of its section quotas.
const focus = {
  TCS: ["Successive percentages", "Data interpretation", "Syllogism", "Reading comprehension"],
  Wipro: ["Ratios", "Sequencing", "Workplace writing", "Error spotting"],
  Cognizant: ["Work rates", "Weighted average", "Data interpretation", "State tracking"],
  Google: ["Complexity", "Graphs", "Hash tables", "Arrays"],
  Microsoft: ["Testing", "Trees", "Binary search", "Linked lists"],
  Infosys: ["Number series", "Constraints", "Data sufficiency"],
  Amazon: ["Queues", "Arrays", "Critical reasoning"],
};

export const tracks = [
  ["Mixed", [3,3,2,2], "Balanced placement practice"],
  ["TCS", [4,3,3,0], "NQT foundation topics", "https://www.tcs.com/careers/india/tcs-all-india-nqt-hiring"],
  ["Wipro", [3,3,4,0], "WILP objective skills", "https://app.joinsuperset.com/company/wipro/wilp.html"],
  ["Cognizant", [7,3,0,0], "GenC numerical focus, third-party reference", "https://prepinsta.com/cognizant/"],
  ["Google", [1,2,0,7], "Technical interview preparation", "https://services.google.com/fh/files/misc/preparing_for_google_technical_internship_interviews.pdf"],
  ["Microsoft", [0,2,0,8], "Technical problem solving", "https://careers.microsoft.com/v2/global/en/hiring-tips/technical-interviewing"],
  ["Infosys", [3,4,2,1], "CampusPilot reasoning mix"],
  ["Amazon", [2,2,0,6], "CampusPilot technical mix"],
  ...categories.map((label,i) => [label, categories.map((_,j) => i===j ? 10 : 0), "Section practice"]),
].map(([name,mix,description,source]) => ({ name, mix, description, source, focus: focus[name] || [] }));

export function shuffle(list) {
  const items = [...list];
  for (let i=items.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [items[i],items[j]] = [items[j],items[i]];
  }
  return items;
}
export function bank(n) {
  return [quantitative(n), ...[reasoning,verbal,technical].map(rows => rows.map(([topic,prompt,key,a,b,c,why]) =>
    question(topic,prompt,key,[a,b,c],why)))].map((group,i) => group.map(q => ({...q, section: categories[i]})));
}
export function paper(track, size) {
  const groups = bank(Math.floor(Math.random()*9)+1);
  return groups.flatMap((group,i) => {
    const pool = shuffle(group);
    const required = track.focus.map(topic => pool.find(q => q.topic === topic)).filter(Boolean);
    const rest = pool.filter(q => !required.includes(q));
    return shuffle([...required, ...rest].slice(0,track.mix[i]*size/10));
  }).map(q => {
    const choices = shuffle(q.choices);
    return { ...q, choices, correct: choices.indexOf(q.choices[0]) };
  });
}
