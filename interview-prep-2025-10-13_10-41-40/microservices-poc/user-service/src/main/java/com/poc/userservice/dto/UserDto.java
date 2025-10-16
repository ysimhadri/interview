package com.poc.userservice.dto;

import com.fasterxml.jackson.annotation.JsonInclude;\nimport jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class UserDto {
    
    private Long id;
    
    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 50, message = "Username must be between 3 and 50 characters")
    private String username;
    
    @NotBlank(message = "Email is required")
    @Email(message = "Email should be valid")
    private String email;
    
    @JsonInclude(JsonInclude.Include.NON_EMPTY)
    private String password;
    
    private String firstName;
    private String lastName;
    private String phoneNumber;
    
    private AddressDto address;
    
    private String status;
    private Set<String> roles;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AddressDto {
        private String street;
        private String city;
        private String state;
        private String country;
        private String postalCode;
    }
}

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
class CreateUserRequest {
    
    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 50)
    private String username;
    
    @NotBlank(message = "Email is required")
    @Email
    private String email;
    
    @NotBlank(message = "Password is required")
    @Size(min = 8, message = "Password must be at least 8 characters")
    private String password;
    
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private UserDto.AddressDto address;
}

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
class UpdateUserRequest {
    private String firstName;
    private String lastName;
    private String phoneNumber;
    private UserDto.AddressDto address;
    private String status;
}