@contract
Feature: API contract — schema and content-type

  Background:
    Given the Activity Ranking API is available

  Scenario: Rankings response has the documented top-level shape
    When I request rankings for city "Hyderabad"
    Then the response status should be 200
    And the response content-type should contain "application/json"
    And the response should have fields "city", "forecastDays" and "days"
    And the forecastDays should be 7

  Scenario: City search response has the documented shape
    When I search for cities matching "Hyderabad"
    Then the response status should be 200
    And the response content-type should contain "application/json"
    And the response should have field "matches"
    And the matches should be an array
