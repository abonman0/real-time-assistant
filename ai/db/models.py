# Placeholder ORM models

class TranscriptRecord:
    def __init__(self, user_id: str, text: str):
        self.user_id = user_id
        self.text = text

class PronunciationScoreRecord:
    def __init__(self, user_id: str, scores: dict):
        self.user_id = user_id
        self.scores = scores

class FeedbackRecord:
    def __init__(self, user_id: str, feedback: dict):
        self.user_id = user_id
        self.feedback = feedback

class VocabularyItem:
    def __init__(self, user_id: str, word: str):
        self.user_id = user_id
        self.word = word
