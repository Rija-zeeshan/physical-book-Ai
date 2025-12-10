---
sidebar_position: 2
---

# Chapter 1: Voice-to-Action Pipeline (Whisper + ROS 2)

## Overview

This chapter focuses on building the voice-to-action pipeline that converts natural language voice commands into executable ROS 2 actions for humanoid robots. We'll integrate OpenAI Whisper for speech recognition with ROS 2 action servers to create responsive voice-controlled robot systems.

## Learning Objectives

By the end of this chapter, you will be able to:
1. Set up and configure OpenAI Whisper for real-time speech recognition
2. Process voice commands and extract actionable intents
3. Generate ROS 2 action sequences from natural language commands
4. Implement voice command validation and error handling
5. Create a complete voice-controlled robot system

## Voice Command Architecture

The voice-to-action pipeline consists of several key components:

### System Components

1. **Audio Input**: Microphone array for capturing voice commands
2. **Speech Recognition**: Whisper model for converting speech to text
3. **Natural Language Processing**: Intent extraction and command parsing
4. **Action Mapping**: Converting natural language to ROS 2 actions
5. **Action Execution**: ROS 2 action servers for executing commands
6. **Feedback System**: Audio/visual confirmation of command execution

### Real-time Processing Pipeline

```python
# voice_to_action_pipeline.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String
from geometry_msgs.msg import Twist
from action_msgs.msg import GoalStatus
from builtin_interfaces.msg import Duration
import pyaudio
import numpy as np
import openai
import threading
import queue
import time
from typing import Dict, List, Optional

class VoiceCommandProcessor:
    """Processes voice commands and converts them to ROS 2 actions"""

    def __init__(self):
        # Initialize audio parameters
        self.audio_format = pyaudio.paInt16
        self.channels = 1
        self.rate = 16000  # 16kHz sample rate
        self.chunk = 1024  # Audio chunk size
        self.audio_threshold = 500  # Threshold for voice detection

        # Initialize Whisper client
        # Note: In practice, you would use openai.OpenAI() or a local Whisper model
        # For this example, we'll simulate the Whisper functionality

        # Command mappings
        self.command_mappings = {
            'move forward': 'move_forward',
            'move backward': 'move_backward',
            'turn left': 'turn_left',
            'turn right': 'turn_right',
            'stop': 'stop',
            'go to': 'navigate_to',
            'pick up': 'pick_object',
            'place': 'place_object'
        }

        # Initialize audio stream
        self.audio = pyaudio.PyAudio()
        self.stream = self.audio.open(
            format=self.audio_format,
            channels=self.channels,
            rate=self.rate,
            input=True,
            frames_per_buffer=self.chunk
        )

        # Audio data queue
        self.audio_queue = queue.Queue()

        # Start audio capture thread
        self.capture_thread = threading.Thread(target=self.capture_audio, daemon=True)
        self.capture_thread.start()

        # Voice activity detection
        self.listening = False
        self.last_voice_time = time.time()
        self.voice_timeout = 5.0  # 5 seconds of silence before stopping

    def capture_audio(self):
        """Capture audio from microphone and put it in queue"""
        while True:
            data = self.stream.read(self.chunk)
            audio_data = np.frombuffer(data, dtype=np.int16)

            # Check for voice activity
            if np.abs(audio_data).mean() > self.audio_threshold:
                self.last_voice_time = time.time()
                if not self.listening:
                    self.listening = True
                    print("Listening...")

            # Put audio data in queue
            self.audio_queue.put(audio_data)

            # Stop listening after timeout
            if self.listening and (time.time() - self.last_voice_time > self.voice_timeout):
                self.listening = False
                print("Stopped listening.")

    def process_voice_command(self, audio_data: np.ndarray) -> Optional[str]:
        """Process audio data and return recognized text"""
        # In a real implementation, this would call Whisper API
        # For this example, we'll simulate recognition
        # The actual Whisper processing would happen here

        # Simulated recognition result
        # In practice, you would use: whisper_result = openai.Audio.transcribe(...)
        recognized_text = self.simulate_whisper(audio_data)
        return recognized_text

    def simulate_whisper(self, audio_data: np.ndarray) -> Optional[str]:
        """Simulate Whisper processing (replace with actual Whisper API call)"""
        # This is a placeholder - in real implementation, use actual Whisper
        # openai.Audio.transcribe() or local Whisper model
        return "move forward"  # Simulated result

    def extract_intent(self, text: str) -> Optional[str]:
        """Extract intent from recognized text"""
        text_lower = text.lower().strip()

        # Simple keyword matching (in practice, use more sophisticated NLP)
        for keyword, intent in self.command_mappings.items():
            if keyword in text_lower:
                return intent

        # Try to extract navigation target
        if 'go to' in text_lower:
            # Extract location from command like "go to kitchen"
            parts = text_lower.split('go to')
            if len(parts) > 1:
                location = parts[1].strip()
                return f'navigate_to_{location}'

        return None

    def cleanup(self):
        """Clean up audio resources"""
        self.stream.stop_stream()
        self.stream.close()
        self.audio.terminate()


class VoiceToActionNode(Node):
    def __init__(self):
        super().__init__('voice_to_action_node')

        # Initialize voice command processor
        self.voice_processor = VoiceCommandProcessor()

        # Publishers
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.speech_pub = self.create_publisher(String, '/tts_command', 10)

        # Subscribers
        self.voice_cmd_sub = self.create_subscription(
            String, '/voice_command', self.voice_command_callback, 10
        )

        # Parameters
        self.declare_parameter('command_timeout', 30.0)
        self.declare_parameter('min_confidence', 0.7)
        self.command_timeout = self.get_parameter('command_timeout').value
        self.min_confidence = self.get_parameter('min_confidence').value

        # Active commands tracking
        self.active_commands = {}
        self.command_start_times = {}

        # Real-time voice processing timer
        self.voice_timer = self.create_timer(0.1, self.process_realtime_voice)

        # Status tracking
        self.last_command_time = self.get_clock().now()

    def process_realtime_voice(self):
        """Process voice commands in real-time"""
        try:
            # Check if there's audio data to process
            if not self.voice_processor.audio_queue.empty():
                # Collect audio data for processing
                audio_buffer = []
                while not self.voice_processor.audio_queue.empty():
                    audio_buffer.append(self.voice_processor.audio_queue.get_nowait())

                if audio_buffer:
                    # Concatenate audio chunks
                    full_audio = np.concatenate(audio_buffer)

                    # Process voice command
                    recognized_text = self.voice_processor.process_voice_command(full_audio)

                    if recognized_text:
                        self.get_logger().info(f"Recognized: {recognized_text}")

                        # Publish recognized command
                        cmd_msg = String()
                        cmd_msg.data = recognized_text
                        self.voice_cmd_sub  # This is just for tracking, actual subscription is already set up

                        # Extract intent and execute
                        intent = self.voice_processor.extract_intent(recognized_text)
                        if intent:
                            self.execute_command(intent, recognized_text)

        except queue.Empty:
            pass  # No audio data to process
        except Exception as e:
            self.get_logger().error(f"Error in real-time voice processing: {e}")

    def voice_command_callback(self, msg):
        """Handle voice command from audio processing"""
        command_text = msg.data
        self.get_logger().info(f"Processing voice command: {command_text}")

        # Extract intent from command
        intent = self.voice_processor.extract_intent(command_text)

        if intent:
            self.execute_command(intent, command_text)
        else:
            self.get_logger().warn(f"Could not extract intent from: {command_text}")
            self.speak_response("I didn't understand that command.")

    def execute_command(self, intent: str, original_command: str):
        """Execute the appropriate action based on intent"""
        self.get_logger().info(f"Executing intent: {intent}")

        # Update command tracking
        cmd_id = f"cmd_{time.time()}"
        self.active_commands[cmd_id] = intent
        self.command_start_times[cmd_id] = self.get_clock().now()

        # Execute based on intent
        if intent == 'move_forward':
            self.move_robot(linear_x=0.2, angular_z=0.0)
            self.speak_response("Moving forward.")

        elif intent == 'move_backward':
            self.move_robot(linear_x=-0.2, angular_z=0.0)
            self.speak_response("Moving backward.")

        elif intent == 'turn_left':
            self.move_robot(linear_x=0.0, angular_z=0.3)
            self.speak_response("Turning left.")

        elif intent == 'turn_right':
            self.move_robot(linear_x=0.0, angular_z=-0.3)
            self.speak_response("Turning right.")

        elif intent == 'stop':
            self.stop_robot()
            self.speak_response("Stopping.")

        elif intent.startswith('navigate_to_'):
            location = intent.replace('navigate_to_', '')
            self.navigate_to_location(location)
            self.speak_response(f"Navigating to {location}.")

        else:
            self.get_logger().warn(f"Unknown intent: {intent}")
            self.speak_response("I don't know how to do that.")

    def move_robot(self, linear_x: float, angular_z: float):
        """Send velocity command to robot"""
        cmd_vel = Twist()
        cmd_vel.linear.x = linear_x
        cmd_vel.linear.y = 0.0
        cmd_vel.linear.z = 0.0
        cmd_vel.angular.x = 0.0
        cmd_vel.angular.y = 0.0
        cmd_vel.angular.z = angular_z

        self.cmd_vel_pub.publish(cmd_vel)

    def stop_robot(self):
        """Stop robot movement"""
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.0
        cmd_vel.angular.z = 0.0
        self.cmd_vel_pub.publish(cmd_vel)

    def navigate_to_location(self, location: str):
        """Navigate to a specific location (would integrate with Nav2)"""
        # In a real implementation, this would send a goal to Nav2
        self.get_logger().info(f"Navigating to {location}")
        # For now, just move forward as a placeholder
        self.move_robot(linear_x=0.1, angular_z=0.0)

    def speak_response(self, text: str):
        """Publish text-to-speech response"""
        tts_msg = String()
        tts_msg.data = text
        self.speech_pub.publish(tts_msg)

    def cleanup(self):
        """Clean up resources"""
        self.voice_processor.cleanup()


def main(args=None):
    rclpy.init(args=args)
    node = VoiceToActionNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.cleanup()
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Whisper Integration for Voice Recognition

### Whisper Setup and Configuration

```python
# whisper_integration.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from sensor_msgs.msg import AudioData
import openai
import numpy as np
import threading
import time
import io
import wave
from typing import Optional

class WhisperIntegration:
    """Handles Whisper API integration for speech recognition"""

    def __init__(self, api_key: str, model: str = "whisper-1"):
        # Set OpenAI API key
        openai.api_key = api_key

        # Model configuration
        self.model = model

        # Audio buffer for continuous recognition
        self.audio_buffer = []
        self.buffer_lock = threading.Lock()

        # Recognition parameters
        self.sample_rate = 16000
        self.chunk_duration = 2.0  # Process every 2 seconds of audio
        self.min_audio_duration = 0.5  # Minimum audio to process

        # Status tracking
        self.is_listening = False
        self.last_recognition_time = time.time()

    def add_audio_data(self, audio_data: np.ndarray):
        """Add audio data to the buffer for processing"""
        with self.buffer_lock:
            self.audio_buffer.extend(audio_data.tolist())

    def get_audio_buffer_duration(self) -> float:
        """Get the duration of buffered audio in seconds"""
        with self.buffer_lock:
            if not self.audio_buffer:
                return 0.0
            return len(self.audio_buffer) / self.sample_rate

    def clear_audio_buffer(self):
        """Clear the audio buffer"""
        with self.buffer_lock:
            self.audio_buffer = []

    def process_audio_buffer(self) -> Optional[str]:
        """Process the current audio buffer with Whisper"""
        with self.buffer_lock:
            if not self.audio_buffer:
                return None

            # Check if we have enough audio to process
            duration = self.get_audio_buffer_duration()
            if duration < self.min_audio_duration:
                return None

            # Convert to WAV format for Whisper API
            audio_array = np.array(self.audio_buffer, dtype=np.int16)
            wav_buffer = self.convert_to_wav(audio_array)

            # Clear buffer after processing
            self.clear_audio_buffer()

        try:
            # Create file-like object for Whisper API
            wav_file = io.BytesIO(wav_buffer)
            wav_file.name = "audio.wav"

            # Call Whisper API
            transcript = openai.Audio.transcribe(
                model=self.model,
                file=wav_file,
                response_format="text"
            )

            self.last_recognition_time = time.time()
            return transcript.strip() if transcript else None

        except Exception as e:
            print(f"Whisper API error: {e}")
            return None

    def convert_to_wav(self, audio_data: np.ndarray) -> bytes:
        """Convert numpy audio data to WAV format"""
        # Create WAV file in memory
        wav_buffer = io.BytesIO()

        with wave.open(wav_buffer, 'wb') as wav_file:
            wav_file.setnchannels(1)  # Mono
            wav_file.setsampwidth(2)  # 16-bit
            wav_file.setframerate(self.sample_rate)
            wav_file.writeframes(audio_data.tobytes())

        return wav_buffer.getvalue()


class WhisperNode(Node):
    def __init__(self):
        super().__init__('whisper_node')

        # Parameters
        self.declare_parameter('openai_api_key', '')
        self.declare_parameter('whisper_model', 'whisper-1')
        self.declare_parameter('recognition_interval', 2.0)

        api_key = self.get_parameter('openai_api_key').value
        model = self.get_parameter('whisper_model').value
        self.recognition_interval = self.get_parameter('recognition_interval').value

        if not api_key:
            self.get_logger().error("OpenAI API key is required!")
            return

        # Initialize Whisper integration
        self.whisper = WhisperIntegration(api_key, model)

        # Publishers
        self.transcript_pub = self.create_publisher(String, '/whisper/transcript', 10)
        self.listening_status_pub = self.create_publisher(Bool, '/whisper/listening_status', 10)

        # Subscribers
        self.audio_sub = self.create_subscription(
            AudioData, '/audio_input', self.audio_callback, 10
        )

        # Timers
        self.recognition_timer = self.create_timer(
            self.recognition_interval, self.perform_recognition
        )

        self.status_timer = self.create_timer(1.0, self.publish_status)

        self.get_logger().info("Whisper node initialized")

    def audio_callback(self, msg):
        """Handle incoming audio data"""
        try:
            # Convert audio data from bytes to numpy array
            audio_array = np.frombuffer(msg.data, dtype=np.int16)

            # Add to Whisper buffer
            self.whisper.add_audio_data(audio_array)

        except Exception as e:
            self.get_logger().error(f"Error processing audio: {e}")

    def perform_recognition(self):
        """Perform speech recognition on buffered audio"""
        try:
            transcript = self.whisper.process_audio_buffer()

            if transcript:
                # Publish transcript
                transcript_msg = String()
                transcript_msg.data = transcript
                self.transcript_pub.publish(transcript_msg)

                self.get_logger().info(f"Transcript: {transcript}")

        except Exception as e:
            self.get_logger().error(f"Recognition error: {e}")

    def publish_status(self):
        """Publish listening status"""
        status_msg = Bool()
        status_msg.data = self.whisper.is_listening
        self.listening_status_pub.publish(status_msg)

def main(args=None):
    rclpy.init(args=args)
    node = WhisperNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## ROS 2 Action Mapping

### Action Server Implementation

```python
# action_mapping.py
import rclpy
from rclpy.action import ActionServer, GoalResponse, CancelResponse
from rclpy.node import Node
from rclpy.callback_groups import ReentrantCallbackGroup
from rclpy.executors import MultiThreadedExecutor

from geometry_msgs.msg import Twist, PoseStamped
from std_msgs.msg import String
from move_base_msgs.action import MoveBase
from std_srvs.srv import Empty

import threading
import time
from typing import Dict, Any

class ActionMapperNode(Node):
    def __init__(self):
        super().__init__('action_mapper_node')

        # Command mapping dictionary
        self.command_map = {
            'move_forward': self.execute_move_forward,
            'move_backward': self.execute_move_backward,
            'turn_left': self.execute_turn_left,
            'turn_right': self.execute_turn_right,
            'stop': self.execute_stop,
            'navigate_to': self.execute_navigate_to,
            'pick_object': self.execute_pick_object,
            'place_object': self.execute_place_object
        }

        # Publishers
        self.cmd_vel_pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.goal_pub = self.create_publisher(PoseStamped, '/move_base_simple/goal', 10)

        # Subscribers
        self.voice_cmd_sub = self.create_subscription(
            String, '/voice_command', self.voice_command_callback, 10
        )

        # Action servers
        self.action_server = ActionServer(
            self,
            MoveBase,
            'voice_controlled_navigation',
            self.execute_navigation_callback,
            callback_group=ReentrantCallbackGroup(),
            goal_callback=self.goal_callback,
            cancel_callback=self.cancel_callback
        )

        # Service servers
        self.reset_srv = self.create_service(Empty, 'reset_voice_control', self.reset_callback)

        # Internal state
        self.current_goal = None
        self.is_executing = False
        self.execution_lock = threading.Lock()

        self.get_logger().info("Action Mapper Node initialized")

    def goal_callback(self, goal_request):
        """Accept or reject navigation goal"""
        self.get_logger().info(f"Received navigation goal: {goal_request}")
        return GoalResponse.ACCEPT

    def cancel_callback(self, goal_handle):
        """Accept or reject goal cancellation"""
        self.get_logger().info("Received cancel request")
        return CancelResponse.ACCEPT

    def execute_navigation_callback(self, goal_handle):
        """Execute navigation action"""
        self.get_logger().info("Executing navigation goal")

        feedback_msg = MoveBase.Feedback()
        result_msg = MoveBase.Result()

        try:
            # Extract goal pose
            goal_pose = goal_handle.request.target_pose

            # Publish goal to navigation system
            self.goal_pub.publish(goal_pose)

            # Simulate navigation execution
            for i in range(100):
                if goal_handle.is_cancel_requested:
                    goal_handle.canceled()
                    result_msg.result = False
                    return result_msg

                # Publish feedback
                feedback_msg.feedback = f"Moving toward goal: {i}%"
                goal_handle.publish_feedback(feedback_msg)

                time.sleep(0.1)  # Simulate movement

            # Success
            goal_handle.succeed()
            result_msg.result = True

        except Exception as e:
            self.get_logger().error(f"Navigation execution failed: {e}")
            goal_handle.abort()
            result_msg.result = False

        return result_msg

    def voice_command_callback(self, msg):
        """Process voice command and execute appropriate action"""
        command_text = msg.data
        self.get_logger().info(f"Processing voice command: {command_text}")

        # Parse command and extract action
        action_name = self.parse_command(command_text)

        if action_name in self.command_map:
            # Execute action in a separate thread to avoid blocking
            executor_thread = threading.Thread(
                target=self.execute_action_thread,
                args=(action_name, command_text)
            )
            executor_thread.start()
        else:
            self.get_logger().warn(f"Unknown command: {command_text}")

    def parse_command(self, command_text: str) -> str:
        """Parse voice command and extract action name"""
        # Simple parsing logic (in practice, use more sophisticated NLP)
        command_lower = command_text.lower()

        if 'forward' in command_lower:
            return 'move_forward'
        elif 'backward' in command_lower or 'back' in command_lower:
            return 'move_backward'
        elif 'left' in command_lower:
            return 'turn_left'
        elif 'right' in command_lower:
            return 'turn_right'
        elif 'stop' in command_lower:
            return 'stop'
        elif 'go to' in command_lower or 'navigate to' in command_lower:
            return 'navigate_to'
        elif 'pick' in command_lower or 'grasp' in command_lower:
            return 'pick_object'
        elif 'place' in command_lower or 'put' in command_lower:
            return 'place_object'
        else:
            return 'unknown'

    def execute_action_thread(self, action_name: str, command_text: str):
        """Execute action in separate thread"""
        with self.execution_lock:
            self.is_executing = True
            try:
                action_func = self.command_map[action_name]
                action_func(command_text)
            except Exception as e:
                self.get_logger().error(f"Error executing action {action_name}: {e}")
            finally:
                self.is_executing = False

    def execute_move_forward(self, command_text: str):
        """Execute forward movement"""
        self.get_logger().info("Executing move forward")
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.2  # Forward at 0.2 m/s
        cmd_vel.angular.z = 0.0
        self.cmd_vel_pub.publish(cmd_vel)

    def execute_move_backward(self, command_text: str):
        """Execute backward movement"""
        self.get_logger().info("Executing move backward")
        cmd_vel = Twist()
        cmd_vel.linear.x = -0.2  # Backward at 0.2 m/s
        cmd_vel.angular.z = 0.0
        self.cmd_vel_pub.publish(cmd_vel)

    def execute_turn_left(self, command_text: str):
        """Execute left turn"""
        self.get_logger().info("Executing turn left")
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.0
        cmd_vel.angular.z = 0.3  # Turn left at 0.3 rad/s
        self.cmd_vel_pub.publish(cmd_vel)

    def execute_turn_right(self, command_text: str):
        """Execute right turn"""
        self.get_logger().info("Executing turn right")
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.0
        cmd_vel.angular.z = -0.3  # Turn right at 0.3 rad/s
        self.cmd_vel_pub.publish(cmd_vel)

    def execute_stop(self, command_text: str):
        """Stop robot movement"""
        self.get_logger().info("Executing stop")
        cmd_vel = Twist()
        cmd_vel.linear.x = 0.0
        cmd_vel.angular.z = 0.0
        self.cmd_vel_pub.publish(cmd_vel)

    def execute_navigate_to(self, command_text: str):
        """Navigate to location"""
        self.get_logger().info(f"Executing navigate to: {command_text}")
        # In practice, this would parse the location and send to navigation system
        # For now, just move forward as example
        self.execute_move_forward(command_text)

    def execute_pick_object(self, command_text: str):
        """Pick up object"""
        self.get_logger().info(f"Executing pick object: {command_text}")
        # In practice, this would involve manipulation actions
        # For now, just log the action
        pass

    def execute_place_object(self, command_text: str):
        """Place object"""
        self.get_logger().info(f"Executing place object: {command_text}")
        # In practice, this would involve manipulation actions
        # For now, just log the action
        pass

    def reset_callback(self, request, response):
        """Reset voice control system"""
        self.get_logger().info("Resetting voice control system")
        # Reset internal state
        self.current_goal = None
        self.is_executing = False

        # Stop robot
        self.execute_stop("")

        return response

def main(args=None):
    rclpy.init(args=args)
    node = ActionMapperNode()

    # Use multi-threaded executor to handle action callbacks
    executor = MultiThreadedExecutor()
    executor.add_node(node)

    try:
        executor.spin()
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Voice Command Validation and Error Handling

### Robust Voice Processing

```python
# voice_validation.py
import rclpy
from rclpy.node import Node
from std_msgs.msg import String, Bool
from sensor_msgs.msg import AudioData
from geometry_msgs.msg import Twist
import numpy as np
import threading
import time
from collections import deque, Counter
from typing import List, Dict, Optional

class VoiceCommandValidator:
    """Validates voice commands and handles errors"""

    def __init__(self, confidence_threshold: float = 0.7,
                 command_history_size: int = 10):
        self.confidence_threshold = confidence_threshold
        self.command_history = deque(maxlen=command_history_size)
        self.command_cooldown = 1.0  # 1 second between commands
        self.last_command_time = 0.0

        # Valid command patterns
        self.valid_patterns = [
            r'move (forward|backward|left|right)',
            r'turn (left|right)',
            r'go to (.+)',
            r'navigate to (.+)',
            r'stop',
            r'pick (up|the|a) (.+)',
            r'place (the|a) (.+)',
            r'grab (.+)',
            r'put (.+) (down|there)'
        ]

        # Common command aliases
        self.command_aliases = {
            'go forward': 'move forward',
            'go back': 'move backward',
            'spin left': 'turn left',
            'spin right': 'turn right',
            'halt': 'stop',
            'cease': 'stop',
            'navigate to': 'go to',
            'move to': 'go to'
        }

    def validate_command(self, command: str) -> Dict[str, Any]:
        """Validate a voice command and return validation results"""
        result = {
            'is_valid': False,
            'normalized_command': '',
            'confidence': 0.0,
            'error': '',
            'suggestions': []
        }

        # Check timing (cooldown)
        current_time = time.time()
        if current_time - self.last_command_time < self.command_cooldown:
            result['error'] = 'Command rate too high'
            return result

        # Normalize command
        normalized = self.normalize_command(command)
        result['normalized_command'] = normalized

        # Check against valid patterns
        is_pattern_valid = self.matches_valid_pattern(normalized)

        # Calculate confidence based on various factors
        confidence = self.calculate_confidence(normalized, command)
        result['confidence'] = confidence

        # Validate overall
        result['is_valid'] = is_pattern_valid and confidence >= self.confidence_threshold

        if not result['is_valid']:
            result['suggestions'] = self.generate_suggestions(normalized)
            result['error'] = f'Command not recognized (confidence: {confidence:.2f})'

        # Update history if valid
        if result['is_valid']:
            self.command_history.append({
                'command': normalized,
                'timestamp': current_time,
                'confidence': confidence
            })
            self.last_command_time = current_time

        return result

    def normalize_command(self, command: str) -> str:
        """Normalize command text"""
        # Convert to lowercase and clean
        normalized = command.lower().strip()

        # Apply aliases
        for alias, canonical in self.command_aliases.items():
            if alias in normalized:
                normalized = normalized.replace(alias, canonical)

        # Remove extra whitespace
        normalized = ' '.join(normalized.split())

        return normalized

    def matches_valid_pattern(self, command: str) -> bool:
        """Check if command matches valid patterns"""
        # For simplicity, just check if it contains known action words
        action_words = ['move', 'turn', 'go', 'navigate', 'stop', 'pick', 'place']
        return any(word in command for word in action_words)

    def calculate_confidence(self, normalized: str, original: str) -> float:
        """Calculate confidence score for command"""
        # Base confidence on command length and structure
        words = normalized.split()
        if len(words) < 2:
            return 0.3  # Short commands have lower confidence

        # Check for common action words
        action_words = ['move', 'turn', 'go', 'navigate', 'stop', 'pick', 'place']
        action_count = sum(1 for word in words if word in action_words)

        # Calculate confidence based on action word presence
        confidence = min(1.0, action_count * 0.4 + len(words) * 0.1)

        # Adjust based on command history (avoid repetition)
        recent_commands = [cmd['command'] for cmd in list(self.command_history)[-3:]]
        if normalized in recent_commands:
            confidence *= 0.7  # Reduce confidence for repeated commands

        return min(1.0, confidence)

    def generate_suggestions(self, command: str) -> List[str]:
        """Generate command suggestions"""
        suggestions = []

        # Suggest similar commands based on partial matches
        common_commands = [
            'move forward', 'move backward', 'turn left', 'turn right',
            'go to kitchen', 'go to bedroom', 'stop', 'pick up object'
        ]

        for common_cmd in common_commands:
            if self.calculate_similarity(command, common_cmd) > 0.6:
                suggestions.append(common_cmd)

        return suggestions[:3]  # Return top 3 suggestions

    def calculate_similarity(self, str1: str, str2: str) -> float:
        """Calculate similarity between two strings"""
        # Simple word overlap similarity
        words1 = set(str1.split())
        words2 = set(str2.split())

        if not words1 or not words2:
            return 0.0

        intersection = words1.intersection(words2)
        union = words1.union(words2)

        return len(intersection) / len(union)


class RobustVoiceNode(Node):
    def __init__(self):
        super().__init__('robust_voice_node')

        # Initialize validator
        self.validator = VoiceCommandValidator()

        # Publishers
        self.validated_cmd_pub = self.create_publisher(String, '/validated_voice_command', 10)
        self.error_pub = self.create_publisher(String, '/voice_error', 10)
        self.status_pub = self.create_publisher(Bool, '/voice_system_active', 10)

        # Subscribers
        self.voice_cmd_sub = self.create_subscription(
            String, '/voice_command', self.voice_command_callback, 10
        )

        # Parameters
        self.declare_parameter('enable_validation', True)
        self.enable_validation = self.get_parameter('enable_validation').value

        # System status
        self.system_active = True

        # Status timer
        self.status_timer = self.create_timer(1.0, self.publish_status)

        self.get_logger().info("Robust Voice Node initialized")

    def voice_command_callback(self, msg):
        """Process voice command with validation"""
        command = msg.data
        self.get_logger().info(f"Received voice command: {command}")

        if not self.system_active:
            self.get_logger().warn("Voice system is inactive, ignoring command")
            return

        if self.enable_validation:
            # Validate the command
            validation_result = self.validator.validate_command(command)

            if validation_result['is_valid']:
                # Publish validated command
                validated_msg = String()
                validated_msg.data = validation_result['normalized_command']
                self.validated_cmd_pub.publish(validated_msg)

                self.get_logger().info(f"Validated command: {validated_msg.data}")
            else:
                # Publish error
                error_msg = String()
                error_msg.data = f"Invalid command: {validation_result['error']}"
                self.error_pub.publish(error_msg)

                self.get_logger().warn(f"Invalid command: {command} - {validation_result['error']}")

                # Provide suggestions if available
                if validation_result['suggestions']:
                    suggestion_text = "Did you mean: " + ", ".join(validation_result['suggestions'])
                    self.get_logger().info(suggestion_text)
        else:
            # Validation disabled, pass through
            self.validated_cmd_pub.publish(msg)

    def publish_status(self):
        """Publish system status"""
        status_msg = Bool()
        status_msg.data = self.system_active
        self.status_pub.publish(status_msg)

def main(args=None):
    rclpy.init(args=args)
    node = RobustVoiceNode()

    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        rclpy.shutdown()

if __name__ == '__main__':
    main()
```

## Hands-on Exercise: Complete Voice-to-Action System

### Task: Implement a complete voice-controlled robot system

Create a complete system that:
1. Captures voice commands using simulated audio input
2. Processes commands with Whisper-like functionality
3. Maps natural language to ROS 2 actions
4. Validates commands and handles errors
5. Executes robot movements based on voice commands

### Implementation Steps:

1. **Set up audio processing** for voice command capture
2. **Implement command parsing** to extract intents
3. **Create action mapping** from commands to robot actions
4. **Add validation layer** to ensure command safety
5. **Test with various voice commands**

### Launch Configuration

```xml
<!-- voice_action_pipeline.launch.py -->
from launch import LaunchDescription
from launch_ros.actions import Node
from launch.actions import DeclareLaunchArgument
from launch.substitutions import LaunchConfiguration

def generate_launch_description():
    openai_api_key = LaunchConfiguration('openai_api_key')

    return LaunchDescription([
        # Declare launch arguments
        DeclareLaunchArgument(
            'openai_api_key',
            default_value='',
            description='OpenAI API key for Whisper'
        ),

        # Voice command processor node
        Node(
            package='your_package',
            executable='voice_to_action_node',
            name='voice_to_action_node',
            parameters=[
                {'command_timeout': 30.0},
                {'min_confidence': 0.7}
            ]
        ),

        # Whisper integration node
        Node(
            package='your_package',
            executable='whisper_node',
            name='whisper_node',
            parameters=[
                {'openai_api_key': openai_api_key},
                {'whisper_model': 'whisper-1'},
                {'recognition_interval': 2.0}
            ]
        ),

        # Action mapping node
        Node(
            package='your_package',
            executable='action_mapper_node',
            name='action_mapper_node'
        ),

        # Validation node
        Node(
            package='your_package',
            executable='robust_voice_node',
            name='robust_voice_node',
            parameters=[
                {'enable_validation': True}
            ]
        )
    ])
```

### Testing Commands:

```bash
# Launch the complete voice-to-action pipeline
ros2 launch your_package voice_action_pipeline.launch.py openai_api_key:=your_api_key_here

# Simulate voice commands
ros2 topic pub /voice_command std_msgs/String "data: 'move forward'"

# Monitor system status
ros2 topic echo /voice_system_active
ros2 topic echo /voice_error

# Control robot with voice commands
ros2 topic pub /voice_command std_msgs/String "data: 'turn left'"
ros2 topic pub /voice_command std_msgs/String "data: 'stop'"
```

## Summary

This chapter introduced the Voice-to-Action pipeline that converts natural language voice commands into executable ROS 2 actions for humanoid robots. You learned to integrate OpenAI Whisper for speech recognition, process voice commands with natural language understanding, map commands to ROS 2 actions, and implement validation and error handling for robust operation.

## Next Steps

In the next chapter, we'll explore LLM cognitive planning systems that generate complex action sequences from high-level task descriptions, building upon the voice command processing you've implemented here.