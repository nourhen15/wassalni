package tn.youssef.notificationservice.feign;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import java.util.List;

@FeignClient(name = "auth-service", path = "/api/v1/users", configuration = FeignConfig.class)
public interface UserServiceClient {

    @GetMapping
    List<UserDTO> getAllUsers();
}
