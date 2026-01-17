-- Note: This script seeds sample data for testing
-- In production, users would sign up through the auth flow

-- Sample UUIDs for our test data (these would normally come from auth.users)
-- Doctor 1: Dr. Sarah Chen - Cardiologist
-- Doctor 2: Dr. Michael Roberts - Family Medicine

-- Patient 1: John Smith
-- Patient 2: Emily Johnson  
-- Patient 3: Robert Williams
-- Patient 4: Maria Garcia
-- Patient 5: David Brown

-- For demo purposes, we'll insert directly into the tables
-- Real users would be created through Supabase Auth signup

-- Insert sample doctors (using placeholder UUIDs - in real app these come from auth)
INSERT INTO public.doctors (id, full_name, email, medical_license_number, hospital_affiliation, specialty) VALUES
('11111111-1111-1111-1111-111111111111', 'Dr. Sarah Chen', 'sarah.chen@hospital.com', 'MD-2019-45892', 'City General Hospital', 'Cardiology'),
('22222222-2222-2222-2222-222222222222', 'Dr. Michael Roberts', 'michael.roberts@clinic.com', 'MD-2015-78341', 'Valley Family Clinic', 'Family Medicine')
ON CONFLICT (id) DO NOTHING;

-- Insert sample patients
INSERT INTO public.patients (id, full_name, date_of_birth, email, phone_number, rfid_wristband_id) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'John Smith', '1985-03-15', 'john.smith@email.com', '555-0101', 'RFID-001'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Emily Johnson', '1992-07-22', 'emily.johnson@email.com', '555-0102', 'RFID-002'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Robert Williams', '1978-11-08', 'robert.williams@email.com', '555-0103', 'RFID-003'),
('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Maria Garcia', '1988-05-30', 'maria.garcia@email.com', '555-0104', 'RFID-004'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'David Brown', '1995-01-12', 'david.brown@email.com', '555-0105', 'RFID-005')
ON CONFLICT (id) DO NOTHING;

-- Insert sample appointments with various statuses
INSERT INTO public.appointments (id, doctor_id, patient_id, appointment_date, status, audio_recording_url, audio_duration_seconds) VALUES
-- Dr. Chen's appointments
('a1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2025-01-15 09:00:00+00', 'approved', '/recordings/rec001.mp3', 1245),
('a2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '2025-01-15 10:30:00+00', 'ready_for_review', '/recordings/rec002.mp3', 890),
('a3333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '2025-01-16 14:00:00+00', 'recording_complete', '/recordings/rec003.mp3', 1560),
('a4444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-dddd-dddd-dddddddddddd', '2025-01-17 11:00:00+00', 'scheduled', NULL, NULL),
('a5555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '2025-01-10 09:00:00+00', 'approved', '/recordings/rec005.mp3', 1100),
-- Dr. Roberts' appointments
('a6666666-6666-6666-6666-666666666666', '22222222-2222-2222-2222-222222222222', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '2025-01-14 08:30:00+00', 'approved', '/recordings/rec006.mp3', 980),
('a7777777-7777-7777-7777-777777777777', '22222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '2025-01-15 15:00:00+00', 'ready_for_review', '/recordings/rec007.mp3', 1320),
('a8888888-8888-8888-8888-888888888888', '22222222-2222-2222-2222-222222222222', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '2025-01-16 09:30:00+00', 'recording_complete', '/recordings/rec008.mp3', 750),
('a9999999-9999-9999-9999-999999999999', '22222222-2222-2222-2222-222222222222', 'dddddddd-dddd-dddd-dddd-dddddddddddd', '2025-01-18 10:00:00+00', 'scheduled', NULL, NULL),
('a0000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '2025-01-08 14:00:00+00', 'approved', '/recordings/rec010.mp3', 1450)
ON CONFLICT (id) DO NOTHING;

-- Insert clinical notes
INSERT INTO public.clinical_notes (id, appointment_id, soap_subjective, soap_objective, soap_assessment, soap_plan, patient_summary, status, approved_at) VALUES
-- Approved notes (visible to patients)
('n1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111',
  'Patient reports intermittent chest discomfort over the past 2 weeks, occurring primarily during physical exertion. Describes the sensation as pressure-like, lasting 5-10 minutes. Denies radiation to arm or jaw. No associated shortness of breath, nausea, or diaphoresis. Reports mild stress at work.',
  'Vitals: BP 138/88 mmHg, HR 76 bpm, RR 16, SpO2 98% on room air. Weight: 185 lbs. BMI: 27.2. Cardiovascular exam: Regular rate and rhythm, no murmurs, rubs, or gallops. Lungs clear bilaterally. No peripheral edema. EKG shows normal sinus rhythm without ST changes.',
  'Atypical chest pain, likely musculoskeletal in origin given reproducibility with palpation. Mild hypertension. Overweight. Low suspicion for acute coronary syndrome given presentation and negative EKG findings.',
  '1. Order stress echocardiogram to rule out exercise-induced ischemia\n2. Start low-dose aspirin 81mg daily\n3. Lifestyle modifications: reduce sodium intake, increase physical activity\n4. Follow up in 2 weeks for stress test results\n5. Return immediately if chest pain worsens or new symptoms develop',
  'During your visit, we discussed the chest discomfort you have been experiencing. Your heart exam and EKG looked normal, which is reassuring. To be thorough, I am ordering a stress test to check how your heart responds to exercise. In the meantime, please take a baby aspirin daily and try to reduce salt in your diet. Come back in 2 weeks to review your test results. If your symptoms get worse or you experience any new symptoms, please come in right away or call 911.',
  'approved', '2025-01-15 12:00:00+00'),

('n5555555-5555-5555-5555-555555555555', 'a5555555-5555-5555-5555-555555555555',
  'Patient returns for follow-up after starting blood pressure medication 3 months ago. Reports good compliance with lisinopril 10mg daily. Denies dizziness, cough, or swelling. Occasional mild headaches in the morning.',
  'Vitals: BP 124/82 mmHg, HR 72 bpm. Weight stable at 185 lbs. Heart sounds normal. No edema.',
  'Essential hypertension, well-controlled on current medication. Morning headaches likely tension-type, possibly related to stress.',
  '1. Continue lisinopril 10mg daily\n2. Monitor blood pressure at home twice weekly\n3. Consider stress management techniques\n4. Follow up in 3 months',
  'Your blood pressure has improved nicely with the medication. Keep taking it as prescribed and monitor your blood pressure at home. The morning headaches are likely from stress - try some relaxation techniques. See you in 3 months!',
  'approved', '2025-01-10 11:00:00+00'),

('n6666666-6666-6666-6666-666666666666', 'a6666666-6666-6666-6666-666666666666',
  'Patient presents for annual wellness exam. No acute complaints. Reports occasional fatigue, sleeping 6 hours per night due to work schedule. Diet consists mainly of fast food. Exercises rarely.',
  'Vitals: BP 128/84, HR 80, Weight 210 lbs, Height 5''10", BMI 30.1. General appearance healthy. HEENT normal. Cardiovascular and respiratory exams unremarkable. Abdomen soft, non-tender.',
  'Obesity (BMI 30.1). Pre-hypertension. Lifestyle factors contributing to fatigue and weight issues. Due for routine health screenings.',
  '1. Order comprehensive metabolic panel and lipid panel\n2. Discuss nutrition counseling referral\n3. Goal: 7-8 hours sleep per night\n4. Start with 30 min walking 3x/week\n5. Return for lab review in 2 weeks',
  'Your annual checkup shows you are in generally good health, but there are some areas we can improve. Your weight and blood pressure are slightly elevated. I have ordered some blood tests to check your cholesterol and blood sugar. Try to get more sleep and start with short daily walks. We will review your lab results together in 2 weeks.',
  'approved', '2025-01-14 10:00:00+00'),

('n0000000-0000-0000-0000-000000000000', 'a0000000-0000-0000-0000-000000000000',
  'Patient presents with 3-day history of sore throat, low-grade fever (100.4°F at home), and fatigue. Denies cough, runny nose, or difficulty breathing. No known sick contacts.',
  'Vitals: Temp 99.8°F, BP 118/76, HR 82. Oropharynx erythematous with tonsillar exudates. Anterior cervical lymphadenopathy present. Lungs clear. Rapid strep test positive.',
  'Acute streptococcal pharyngitis (strep throat).',
  '1. Amoxicillin 500mg TID x 10 days\n2. Rest and adequate hydration\n3. Acetaminophen or ibuprofen for pain/fever\n4. Return if symptoms worsen or no improvement in 48-72 hours',
  'You have strep throat, which is a bacterial infection. I am prescribing antibiotics - please take them for the full 10 days even if you feel better. Rest, drink plenty of fluids, and you can take Tylenol or Advil for the pain and fever. You should start feeling better within a couple of days. If not, please call us.',
  'approved', '2025-01-08 15:30:00+00'),

-- Ready for review notes
('n2222222-2222-2222-2222-222222222222', 'a2222222-2222-2222-2222-222222222222',
  'Patient reports persistent migraine headaches, occurring 3-4 times per week for the past month. Describes throbbing pain, primarily on the right side, with associated photophobia and nausea. Current OTC pain relievers provide minimal relief.',
  'Vitals: BP 122/78, HR 68. Neurological exam: Cranial nerves II-XII intact. No focal deficits. Fundoscopic exam normal. No papilledema.',
  'Chronic migraine without aura. Frequency suggests need for preventive therapy.',
  '1. Start sumatriptan 50mg for acute attacks\n2. Begin topiramate 25mg daily for prevention\n3. Maintain headache diary\n4. Avoid known triggers (stress, irregular sleep)\n5. Follow up in 4 weeks',
  'You have been having frequent migraines. I am starting you on two medications - one to take when you get a migraine and another to help prevent them. Please keep track of your headaches in a diary so we can see if the prevention medication is working. Try to maintain a regular sleep schedule and manage stress. We will check in again in 4 weeks.',
  'ready_for_review', NULL),

('n7777777-7777-7777-7777-777777777777', 'a7777777-7777-7777-7777-777777777777',
  'Patient presents for evaluation of persistent lower back pain x 6 weeks. Pain rated 6/10, worse with prolonged sitting. Works at desk job. Has tried stretching with minimal improvement. No radiation to legs, no numbness or weakness.',
  'Vitals normal. Lumbar spine: Mild paraspinal muscle tenderness. Range of motion limited by pain. Straight leg raise negative bilaterally. Sensation and reflexes intact.',
  'Mechanical low back pain, likely musculoskeletal strain related to prolonged sitting and poor posture.',
  '1. Physical therapy referral - 2x/week for 4 weeks\n2. Ergonomic workstation assessment\n3. NSAIDs as needed for pain\n4. Core strengthening exercises\n5. Follow up in 4 weeks',
  'Your back pain appears to be from muscle strain, likely related to your desk work. Physical therapy will help strengthen your core and improve your posture. I also recommend getting your workstation set up ergonomically. You can take anti-inflammatory medication like ibuprofen for pain as needed.',
  'ready_for_review', NULL),

-- Recording complete notes (partial/draft)
('n3333333-3333-3333-3333-333333333333', 'a3333333-3333-3333-3333-333333333333',
  'Patient reports shortness of breath with exertion over past 3 weeks. Also notes swelling in ankles by end of day. History of hypertension.',
  'BP 142/92, HR 88, Weight up 8 lbs from last visit. Bilateral lower extremity edema 1+. Mild crackles at lung bases.',
  'Possible early heart failure exacerbation. Need further workup.',
  'Pending additional assessment',
  NULL,
  'draft', NULL),

('n8888888-8888-8888-8888-888888888888', 'a8888888-8888-8888-8888-888888888888',
  'Patient with type 2 diabetes presents for routine follow-up. Reports good compliance with metformin. Occasional hypoglycemic symptoms in late afternoon.',
  'BP 130/82, Weight 195 lbs. A1C 7.2% (improved from 7.8%). Foot exam: No lesions, sensation intact.',
  'Type 2 diabetes, improved control. Hypoglycemia episodes need evaluation.',
  'Pending meal timing discussion',
  NULL,
  'draft', NULL)
ON CONFLICT (id) DO NOTHING;

-- Insert sample patient questions
INSERT INTO public.patient_questions (appointment_id, patient_id, question, answer) VALUES
('a1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 
  'Is it safe to exercise while I wait for my stress test?',
  'Light exercise like walking is generally safe, but avoid strenuous activities until we review your stress test results. If you experience any chest discomfort during activity, stop immediately and rest. Contact us if symptoms persist.'),
('a1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Should I take the aspirin with food?',
  'Yes, taking aspirin with food can help reduce stomach irritation. Take it with a meal or a snack. If you experience any stomach upset, let us know.'),
('a6666666-6666-6666-6666-666666666666', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
  'What types of foods should I avoid to help with my blood pressure?',
  'Based on your visit notes, reducing sodium (salt) is important for blood pressure. Avoid processed foods, canned soups, deli meats, and fast food which are high in sodium. Focus on fresh fruits, vegetables, and lean proteins. A DASH diet is recommended for blood pressure management.')
ON CONFLICT DO NOTHING;
