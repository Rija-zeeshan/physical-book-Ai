# Data Model: Physical AI & Humanoid Robotics Book

## Core Entities

### Book Module
- **id**: string (unique identifier, e.g., "module-1-ros2")
- **title**: string (e.g., "The Robotic Nervous System (ROS 2)")
- **description**: string (brief description of the module)
- **chapters**: array of Chapter objects
- **word_count**: integer (target word count for the module)
- **prerequisites**: array of string (prerequisites for this module)
- **learning_objectives**: array of string (what students will learn)
- **status**: enum (draft, review, published)

### Chapter
- **id**: string (unique identifier within module, e.g., "chapter-1-intro-ros2")
- **title**: string (e.g., "Introduction to ROS 2 Concepts")
- **content**: string (Markdown content)
- **word_count**: integer (actual word count)
- **estimated_reading_time**: integer (in minutes)
- **hands_on_exercises**: array of Exercise objects
- **diagrams**: array of Diagram objects
- **module_id**: string (reference to parent module)

### Exercise
- **id**: string (unique identifier)
- **title**: string (e.g., "Creating Your First ROS 2 Node")
- **description**: string (what the exercise teaches)
- **instructions**: string (step-by-step instructions in Markdown)
- **code_examples**: array of CodeExample objects
- **expected_outcomes**: array of string (what students should achieve)
- **difficulty_level**: enum (beginner, intermediate, advanced)
- **estimated_completion_time**: integer (in minutes)
- **chapter_id**: string (reference to parent chapter)

### CodeExample
- **id**: string (unique identifier)
- **language**: string (e.g., "python", "cpp", "bash")
- **code**: string (the actual code)
- **explanation**: string (explanation of the code in Markdown)
- **file_path**: string (where this code should be saved)
- **exercise_id**: string (reference to parent exercise, if applicable)

### Diagram
- **id**: string (unique identifier)
- **title**: string (e.g., "ROS 2 Architecture Overview")
- **description**: string (what the diagram illustrates)
- **file_path**: string (path to diagram file)
- **alt_text**: string (accessibility text)
- **chapter_id**: string (reference to parent chapter)

### RAG Document
- **id**: string (unique identifier for the document chunk)
- **content**: string (the text content of this chunk)
- **source_path**: string (path to the original document)
- **module_id**: string (which module this content belongs to)
- **chapter_id**: string (which chapter this content belongs to)
- **embedding**: array of float (vector embedding for similarity search)
- **metadata**: object (additional metadata like page numbers, headings)

### UserQuery
- **id**: string (unique identifier for the query)
- **question**: string (the user's question)
- **timestamp**: datetime (when the query was made)
- **user_id**: string (identifier for the user, if available)
- **session_id**: string (identifier for the conversation session)

### RAGResponse
- **id**: string (unique identifier for the response)
- **query_id**: string (reference to the original query)
- **answer**: string (the AI-generated answer)
- **source_documents**: array of string (IDs of documents used to generate answer)
- **confidence_score**: float (confidence level of the response)
- **timestamp**: datetime (when the response was generated)
- **query_time_ms**: integer (time taken to generate response)

## Relationships

- Book Module (1) → (Many) Chapter
- Chapter (1) → (Many) Exercise
- Chapter (1) → (Many) Diagram
- Chapter (1) → (Many) RAG Document
- Exercise (1) → (Many) CodeExample
- UserQuery (1) → (1) RAGResponse

## Validation Rules

### Book Module
- Title must be 5-100 characters
- Description must be 10-500 characters
- Word count must be between 4,000 and 6,000
- Learning objectives must have at least 2 items
- Status must be one of the defined enum values

### Chapter
- Title must be 5-100 characters
- Content must not be empty
- Word count must match actual content length
- Estimated reading time must be between 5-60 minutes
- Module ID must reference an existing module

### Exercise
- Title must be 5-100 characters
- Instructions must not be empty
- Difficulty level must be one of the defined enum values
- Estimated completion time must be between 10-120 minutes
- Chapter ID must reference an existing chapter

### CodeExample
- Language must be a supported programming language
- Code must not be empty
- File path must be valid and follow project conventions
- Exercise ID can be null if the code example is in a chapter directly

### RAG Document
- Content must not be empty
- Source path must reference an existing document
- Embedding must be a valid vector array
- Module ID and Chapter ID must reference existing entities

## State Transitions

### Book Module
- draft → review (when content is complete and ready for review)
- review → published (when reviewed and approved)
- published → review (when updates are needed)

### Chapter
- draft → review → published (same pattern as module)

### Exercise
- draft → review → published (same pattern as module)