package com.poc.userservice.service;

import com.poc.userservice.dto.UserDto;
import com.poc.userservice.exception.ResourceNotFoundException;
import com.poc.userservice.exception.UserAlreadyExistsException;
import com.poc.userservice.model.User;
import com.poc.userservice.repository.UserRepository;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.CachePut;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserService {
    
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RabbitTemplate rabbitTemplate;
    private final UserMapper userMapper;
    
    @Cacheable(value = "users", key = "#id")
    public UserDto getUserById(Long id) {
        log.info("Fetching user with id: {}", id);
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        return userMapper.toDto(user);
    }
    
    @Cacheable(value = "users", key = "#username")
    public UserDto getUserByUsername(String username) {
        log.info("Fetching user with username: {}", username);
        User user = userRepository.findByUsername(username)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + username));
        return userMapper.toDto(user);
    }
    
    public Page<UserDto> getAllUsers(Pageable pageable) {
        log.info("Fetching all users with pagination");
        return userRepository.findAll(pageable)
            .map(userMapper::toDto);
    }
    
    @CachePut(value = "users", key = "#result.id")
    public UserDto createUser(UserDto userDto) {
        log.info("Creating new user with username: {}", userDto.getUsername());
        
        // Check if user already exists
        if (userRepository.existsByUsername(userDto.getUsername())) {
            throw new UserAlreadyExistsException("Username already exists: " + userDto.getUsername());
        }
        
        if (userRepository.existsByEmail(userDto.getEmail())) {
            throw new UserAlreadyExistsException("Email already exists: " + userDto.getEmail());
        }
        
        User user = userMapper.toEntity(userDto);
        user.setPassword(passwordEncoder.encode(userDto.getPassword()));
        user.setStatus(User.UserStatus.ACTIVE);
        user.setRoles(Set.of(User.Role.USER));
        
        User savedUser = userRepository.save(user);
        
        // Send event to message queue
        publishUserEvent("USER_CREATED", savedUser.getId());
        
        return userMapper.toDto(savedUser);
    }
    
    @CachePut(value = "users", key = "#id")
    public UserDto updateUser(Long id, UserDto userDto) {
        log.info("Updating user with id: {}", id);
        
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        
        // Update only non-null fields
        if (userDto.getFirstName() != null) {
            user.setFirstName(userDto.getFirstName());
        }
        if (userDto.getLastName() != null) {
            user.setLastName(userDto.getLastName());
        }
        if (userDto.getPhoneNumber() != null) {
            user.setPhoneNumber(userDto.getPhoneNumber());
        }
        if (userDto.getAddress() != null) {
            // Map address DTO to entity
        }
        
        User updatedUser = userRepository.save(user);
        
        // Send event to message queue
        publishUserEvent("USER_UPDATED", updatedUser.getId());
        
        return userMapper.toDto(updatedUser);
    }
    
    @CacheEvict(value = "users", key = "#id")
    public void deleteUser(Long id) {
        log.info("Deleting user with id: {}", id);
        
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
        
        // Soft delete - just change status
        user.setStatus(User.UserStatus.DELETED);
        userRepository.save(user);
        
        // Send event to message queue
        publishUserEvent("USER_DELETED", id);
    }
    
    @CircuitBreaker(name = "user-service", fallbackMethod = "searchUsersFallback")
    @Retry(name = "user-service")
    public List<UserDto> searchUsers(String query) {
        log.info("Searching users with query: {}", query);
        return userRepository.searchUsers(query).stream()
            .map(userMapper::toDto)
            .collect(Collectors.toList());
    }
    
    // Fallback method for circuit breaker
    public List<UserDto> searchUsersFallback(String query, Exception ex) {
        log.error("Search failed, returning empty list. Error: {}", ex.getMessage());
        return List.of();
    }
    
    private void publishUserEvent(String eventType, Long userId) {
        try {
            UserEvent event = UserEvent.builder()
                .eventType(eventType)
                .userId(userId)
                .timestamp(System.currentTimeMillis())
                .build();
            
            rabbitTemplate.convertAndSend("user-events", eventType, event);
            log.info("Published {} event for user {}", eventType, userId);
        } catch (Exception e) {
            log.error("Failed to publish user event: {}", e.getMessage());
        }
    }
    
    @lombok.Data
    @lombok.Builder
    static class UserEvent {
        private String eventType;
        private Long userId;
        private Long timestamp;
    }
}

// Mapper interface (using MapStruct)
interface UserMapper {
    UserDto toDto(User user);
    User toEntity(UserDto dto);
}