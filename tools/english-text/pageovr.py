"""question pages that are mostly a picture: the words typed out by eye, the picture cut out (y range as px of a 425-high thumbnail)"""
P={
'1-0130':(["Question 5 (5 marks)","Text 4 - Feature Article including either Text 1, Text 2 or Text 3","","Evaluate how these texts prompt us to draw conclusions about the fragility and strength of the human condition.","","Support your response with reference to the feature article and ONE other text from the Stimulus Booklet.","","Text one – Visual"],160,398,["© Tori Press"]),
'1-0223':(["Question 1 (3 marks)","Use Text 1 – Posters to answer this question.","","Compare how the two posters suggest the importance of sharing diverse human experiences.","","Text 1 — Posters"],145,418,[]),
'1-0315':(["Question 1 (3 marks)","Explain how the image represents an experience of belonging.","","Text 1 – Image"],132,403,["BlaQ Aboriginal Corporation, “Still Here Still Queer” Campaign"]),
'1-0362':(["Question 1 (3 marks)","How does the composer use visual devices to communicate an idea about imagination?","","Text 1 – Illustration"],84,399,["The Shape of Ideas","GRANT SNIDER"]),
'1-0445':(["Question 1 (3 marks)","Use Text 1 to answer this question","","Explain how the cartoon communicates an idea about the human experience.","","Text One – Cartoon"],115,313,["Cartoon by Michael Leunig"]),
'1-0452':(["Question 5 (6 marks)","In your response discuss TWO texts.","","You must use TWO of the texts: Text 1, Text 2, Text 3 and Text 4.","","Compare how the personal experiences represented in two texts explore the complexity of human experiences.","","Text One – Cartoon"],143,341,["Cartoon by Michael Leunig"]),
'2-0386':(["Question 2 (3 marks)","How does Bechdel represent the nature of the relationship between father and daughter?","","Text 2 – Graphic novel extract","Fun Home (2006) – Alison Bechdel"],106,424,[]),
'3-0008':(["Analyse how Text 1 represents knowledge as part of the collective human experience.","","Text 1 — Image","From Making Sense of Complexity by Sarah Firth"],150,378,[]),
'3-0027':(["How do the photograph and diagram represent the emotions and qualities arising from human experiences?","(3 marks)","","Text 1 – Images"],100,288,["1968 Olympics Black Power Salute","*African-American athletes Tommie Smith and John Carlos each raised a black-gloved fist during the playing of the US national anthem, “The Star-Spangled Banner” (1968)"]),
'3-0078':(["What human experience is being explored and how is it shown?","","Text one – graphic"],214,425,[]),
'3-0084':(["Compare the ways human experience shapes identity in TEXT 4 and ONE other text of your choosing from TEXT 1, 2 or 3.","","Text one – graphic"],214,425,[]),
}
P.update({
'2-0518':(["How does the illustration convey a feeling of anxiety?","","Text 1 – Magazine cover"],82,425,[]),
'2-0519':(["Compare the ways both texts represent varied interactions between humans and their world.","","Text 1 – Magazine cover"],82,425,[]),
'3-0048':(["How does the poster aim to challenge assumptions about human relationships?","","Text one – Film Poster"],62,425,[]),
'3-0049':(["Compare how these texts give insights into individual OR shared human experiences.","","Text one – Film Poster"],62,425,[]),
'3-0240':(["Question 5 (5 marks)","Text 4 — Essay extract and ONE other text (from Texts 1–3)","","Compare how Text 4 and ONE other text focus on the human experience of fulfillment.","","Text 1 – Image"],165,268,["DAVID WIESNER","from Flotsam"]),
})
# scans whose page edge looks like a picture frame: they are all text
TEXT=set('2-0099 2-0103 2-0105 3-0035 3-0036 3-0038 3-0040 3-0042 3-0043 3-0044 3-0045 3-0046 3-0272 3-0274 3-0334 3-0338 3-0340 3-0342 3-0345 3-0346 3-0356 3-0358 3-0361 3-0363 3-0364 3-0373 3-0378 3-0408 3-0410 3-0414 3-0422'.split())
TEXT|={'3-0519'}
TEXT|={'3-0407'}
TEXT|={'1-0291'}
