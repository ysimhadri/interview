package com.poc.userservice.controller;

import com.poc.userservice.dto.UserDto;
import com.poc.userservice.service.UserService;
import io.micrometer.core.annotation.Timed;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "User Management", description = "User management API endpoints")
public class UserController {
    
    private final UserService userService;
    
    @GetMapping("/{id}")
    @Operation(summary = "Get user by ID")
    @ApiResponse(responseCode = "200", description = "User found")
    @ApiResponse(responseCode = "404", description = "User not found")
    @Timed(value = "user.get.by.id", description = "Time taken to get user by id")
    public ResponseEntity<UserDto> getUserById(@PathVariable Long id) {
        log.info("REST request to get User : {}", id);
        UserDto user = userService.getUserById(id);
        return ResponseEntity.ok(user);
    }
    
    @GetMapping("/username/{username}")
    @Operation(summary = "Get user by username")
    @Timed(value = "user.get.by.username")
    public ResponseEntity<UserDto> getUserByUsername(@PathVariable String username) {
        log.info("REST request to get User by username : {}", username);
        UserDto user = userService.getUserByUsername(username);
        return ResponseEntity.ok(user);
    }
    
    @GetMapping
    @Operation(summary = "Get all users with pagination")
    @Timed(value = "user.get.all")
    public ResponseEntity<Page<UserDto>> getAllUsers(
            @PageableDefault(size = 20, sort = "id", direction = Sort.Direction.DESC) Pageable pageable) {
        log.info("REST request to get all Users with pagination");
        Page<UserDto> page = userService.getAllUsers(pageable);
        return ResponseEntity.ok(page);
    }
    
    @GetMapping("/search")
    @Operation(summary = "Search users")
    @Timed(value = "user.search")
    public ResponseEntity<List<UserDto>> searchUsers(@RequestParam String query) {
        log.info("REST request to search Users with query : {}", query);
        List<UserDto> users = userService.searchUsers(query);
        return ResponseEntity.ok(users);
    }
    
    @PostMapping
    @Operation(summary = "Create a new user")
    @ApiResponse(responseCode = "201", description = "User created successfully")
    @ApiResponse(responseCode = "400", description = "Invalid input")
    @ApiResponse(responseCode = "409", description = "User already exists")
    @Timed(value = "user.create")
    public ResponseEntity<UserDto> createUser(@Valid @RequestBody UserDto userDto) {
        log.info("REST request to create User : {}", userDto.getUsername());
        
        if (userDto.getId() != null) {
            return ResponseEntity.badRequest().build();
        }
        
        UserDto createdUser = userService.createUser(userDto);
        return ResponseEntity
            .created(URI.create("/api/users/" + createdUser.getId()))
            .body(createdUser);
    }
    
    @PutMapping("/{id}")
    @Operation(summary = "Update an existing user")
    @ApiResponse(responseCode = "200", description = "User updated successfully")
    @ApiResponse(responseCode = "404", description = "User not found")
    @Timed(value = "user.update")
    @PreAuthorize("hasRole('ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<UserDto> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserDto userDto) {
        log.info("REST request to update User : {}", id);
        UserDto updatedUser = userService.updateUser(id, userDto);
        return ResponseEntity.ok(updatedUser);
    }
    
    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a user")
    @ApiResponse(responseCode = "204", description = "User deleted successfully")
    @ApiResponse(responseCode = "404", description = "User not found")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Timed(value = "user.delete")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        log.info("REST request to delete User : {}", id);
        userService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }
    
    @GetMapping("/health")
    @Operation(summary = "Health check endpoint")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("User Service is running!");
    }
}