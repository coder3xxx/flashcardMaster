-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Modules table
CREATE TABLE IF NOT EXISTS modules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  color_scheme TEXT DEFAULT 'indigo',
  order_index INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Topics table (topics belong to modules)
CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  module_id UUID NOT NULL REFERENCES modules ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  order_index INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Cards table (flashcards linked to topics)
CREATE TABLE IF NOT EXISTS cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID NOT NULL REFERENCES topics ON DELETE CASCADE,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  front_image_url TEXT,
  front_type TEXT DEFAULT 'text', -- 'text' or 'image'
  back_image_url TEXT,
  back_audio_url TEXT,
  back_video_url TEXT,
  back_type TEXT DEFAULT 'text', -- 'text', 'image', 'audio', 'video'
  order_index INT DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Study progress tracking
CREATE TABLE IF NOT EXISTS study_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  card_id UUID NOT NULL REFERENCES cards ON DELETE CASCADE,
  topic_id UUID NOT NULL REFERENCES topics ON DELETE CASCADE,
  times_studied INT DEFAULT 0,
  last_studied TIMESTAMP WITH TIME ZONE,
  ease_factor FLOAT DEFAULT 2.5, -- for spaced repetition
  next_review_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Update existing records to have proper order_index based on created_at
-- (This will only affect records if tables already existed with data)
UPDATE modules SET order_index = sub.row_num - 1
FROM (
  SELECT id, row_number() OVER (ORDER BY created_at ASC) as row_num
  FROM modules
) AS sub
WHERE modules.id = sub.id;

UPDATE topics SET order_index = sub.row_num - 1
FROM (
  SELECT id, row_number() OVER (PARTITION BY module_id ORDER BY created_at ASC) as row_num
  FROM topics
) AS sub
WHERE topics.id = sub.id;

UPDATE cards SET order_index = sub.row_num - 1
FROM (
  SELECT id, row_number() OVER (PARTITION BY topic_id ORDER BY created_at ASC) as row_num
  FROM cards
) AS sub
WHERE cards.id = sub.id;

-- Enable Row Level Security (RLS)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_progress ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Modules policies
CREATE POLICY "Users can view their own modules" ON modules FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own modules" ON modules FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own modules" ON modules FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own modules" ON modules FOR DELETE USING (auth.uid() = user_id);

-- Topics policies
CREATE POLICY "Users can view topics in their modules" ON topics FOR SELECT USING (
  EXISTS (SELECT 1 FROM modules WHERE modules.id = topics.module_id AND modules.user_id = auth.uid())
);
CREATE POLICY "Users can insert topics in their modules" ON topics FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM modules WHERE modules.id = topics.module_id AND modules.user_id = auth.uid())
);
CREATE POLICY "Users can update topics in their modules" ON topics FOR UPDATE USING (
  EXISTS (SELECT 1 FROM modules WHERE modules.id = topics.module_id AND modules.user_id = auth.uid())
);
CREATE POLICY "Users can delete topics in their modules" ON topics FOR DELETE USING (
  EXISTS (SELECT 1 FROM modules WHERE modules.id = topics.module_id AND modules.user_id = auth.uid())
);

-- Cards policies
CREATE POLICY "Users can view cards in their topics" ON cards FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM topics 
    JOIN modules ON modules.id = topics.module_id 
    WHERE topics.id = cards.topic_id AND modules.user_id = auth.uid()
  )
);
CREATE POLICY "Users can insert cards in their topics" ON cards FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM topics 
    JOIN modules ON modules.id = topics.module_id 
    WHERE topics.id = cards.topic_id AND modules.user_id = auth.uid()
  )
);
CREATE POLICY "Users can update cards in their topics" ON cards FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM topics 
    JOIN modules ON modules.id = topics.module_id 
    WHERE topics.id = cards.topic_id AND modules.user_id = auth.uid()
  )
);
CREATE POLICY "Users can delete cards in their topics" ON cards FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM topics 
    JOIN modules ON modules.id = topics.module_id 
    WHERE topics.id = cards.topic_id AND modules.user_id = auth.uid()
  )
);

-- Study progress policies
CREATE POLICY "Users can view their study progress" ON study_progress FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their study progress" ON study_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their study progress" ON study_progress FOR UPDATE USING (auth.uid() = user_id);