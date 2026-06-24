package com.gastropro.service;

import com.gastropro.exception.ResourceNotFoundException;
import com.gastropro.model.dto.UserDto;
import com.gastropro.model.entity.User;
import com.gastropro.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    public Page<UserDto> getAll(Pageable pageable) {
        return userRepository.findAll(pageable).map(this::toDto);
    }

    public UserDto getById(Long id) {
        return toDto(findUser(id));
    }

    @Transactional
    public UserDto updateUser(Long id, UserDto dto) {
        User user = findUser(id);
        user.setFirstName(dto.getFirstName());
        user.setLastName(dto.getLastName());
        user.setPhone(dto.getPhone());
        user.setAddress(dto.getAddress());
        return toDto(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long id) {
        User user = findUser(id);
        user.setIsActive(false);
        userRepository.save(user);
    }

    @Transactional
    public UserDto toggleActive(Long id) {
        User user = findUser(id);
        user.setIsActive(!user.getIsActive());
        return toDto(userRepository.save(user));
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    private UserDto toDto(User user) {
        return UserDto.builder()
                .id(user.getId())
                .email(user.getEmail())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .phone(user.getPhone())
                .address(user.getAddress())
                .role(user.getRole().name())
                .createdAt(user.getCreatedAt())
                .isActive(user.getIsActive())
                .build();
    }
}
